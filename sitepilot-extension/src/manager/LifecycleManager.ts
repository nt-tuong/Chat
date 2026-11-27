// lifecycle/LifecycleManager.ts
import { LifecycleStage, LIFECYCLE_ORDER } from '@/constants/stages';
import {
  ILifecycleHookProps,
  ILifecycleTransitionProps,
} from '@/models/LifecycleManager';
import { debugLog } from '@/utils';

export class LifecycleManager {
  private static _instance: LifecycleManager;

  private currentStage: LifecycleStage = LifecycleStage.INIT;
  private hooks = new Map<LifecycleStage, ILifecycleHookProps[]>();
  private stageData = new Map<LifecycleStage, any>();
  private transitions: ILifecycleTransitionProps[] = [];
  private isTransitioning = false;

  // Debug mode
  private debug = process.env.NODE_ENV === 'development';

  private constructor() {
    this._initDebugger();
  }

  public static get instance(): LifecycleManager {
    if (!this._instance) {
      this._instance = new LifecycleManager();
    }

    return this._instance;
  }

  // ===== PUBLIC API =====

  /**
   * Wait for a specific lifecycle stage
   */
  public waitFor(stage: LifecycleStage): Promise<any> {
    if (this.hasReached(stage)) {
      return Promise.resolve(this.stageData.get(stage));
    }

    return new Promise((resolve) => {
      this.on(stage, (data) => resolve(data), { once: true });
    });
  }

  /**
   * Register a hook for a lifecycle stage
   */
  public on(
    stage: LifecycleStage,
    callback: (data?: any) => void | Promise<void>,
    options: { once?: boolean; priority?: number } = {}
  ): () => void {
    const hook: ILifecycleHookProps = {
      callback,
      once: options.once ?? false,
      priority: options.priority ?? 0,
    };

    if (!this.hooks.has(stage)) {
      this.hooks.set(stage, []);
    }

    const hooks = this.hooks.get(stage)!;
    hooks.push(hook);

    // Sort by priority (higher first)
    hooks.sort((a, b) => (b.priority || 0) - (a.priority || 0));

    // If stage already reached, execute immediately
    if (this.hasReached(stage)) {
      this._executeHook(hook, this.stageData.get(stage));
    }

    // Return unsubscribe function
    return () => {
      const index = hooks.indexOf(hook);
      if (index > -1) {
        hooks.splice(index, 1);
      }
    };
  }

  /**
   * Mark a stage as complete and transition
   */
  public async complete(stage: LifecycleStage, data?: any): Promise<void> {
    if (this.isTransitioning) {
      throw new Error(
        `Cannot complete stage ${stage}: already transitioning to ${this.currentStage}`
      );
    }

    // Validate stage order
    if (!this._isValidTransition(this.currentStage, stage)) {
      throw new Error(
        `Invalid lifecycle transition: ${this.currentStage} → ${stage}`
      );
    }

    this.isTransitioning = true;

    try {
      const previousStage = this.currentStage;

      // Store data
      this.stageData.set(stage, data);

      // Log transition
      this._logTransition(previousStage, stage, data);

      // Update current stage
      this.currentStage = stage;

      // Execute hooks
      await this._notifyStage(stage, data);

      this.isTransitioning = false;
    } catch (error) {
      this.isTransitioning = false;
      console.error(`Error completing stage ${stage}:`, error);
      throw error;
    }
  }

  /**
   * Check if a stage has been reached
   */
  public hasReached(stage: LifecycleStage): boolean {
    const currentIndex = LIFECYCLE_ORDER.indexOf(this.currentStage);
    const targetIndex = LIFECYCLE_ORDER.indexOf(stage);

    if (currentIndex === -1 || targetIndex === -1) {
      return false;
    }

    return currentIndex >= targetIndex;
  }

  /**
   * Get current stage
   */
  public getCurrentStage(): LifecycleStage {
    return this.currentStage;
  }

  /**
   * Get data from a completed stage
   */
  public getStageData<T = any>(stage: LifecycleStage): T | undefined {
    return this.stageData.get(stage);
  }

  /**
   * Get all transitions (for debugging)
   */
  public getTransitions(): ILifecycleTransitionProps[] {
    return [...this.transitions];
  }

  /**
   * Reset lifecycle (useful for testing or cleanup)
   */
  public reset(): void {
    this.currentStage = LifecycleStage.INIT;
    this.hooks.clear();
    this.stageData.clear();
    this.transitions = [];
    this.isTransitioning = false;

    debugLog('[Lifecycle] Reset complete');
  }

  // ===== PRIVATE METHODS =====

  private async _notifyStage(stage: LifecycleStage, data?: any): Promise<void> {
    const hooks = this.hooks.get(stage);
    if (!hooks || hooks.length === 0) {
      return;
    }

    // Execute hooks in priority order
    const promises = hooks.map((hook) => this._executeHook(hook, data));
    await Promise.all(promises);

    // Remove "once" hooks
    this.hooks.set(
      stage,
      hooks.filter((h) => !h.once)
    );
  }

  private async _executeHook(
    hook: ILifecycleHookProps,
    data?: any
  ): Promise<void> {
    try {
      await hook.callback(data);
    } catch (error) {
      console.error('[Lifecycle] Hook execution error:', error);
    }
  }

  private _isValidTransition(
    from: LifecycleStage,
    to: LifecycleStage
  ): boolean {
    const fromIndex = LIFECYCLE_ORDER.indexOf(from);
    const toIndex = LIFECYCLE_ORDER.indexOf(to);

    // Must be next stage or same stage (for re-entry)
    return toIndex === fromIndex + 1 || to === from;
  }

  private _logTransition(
    from: LifecycleStage,
    to: LifecycleStage,
    data?: any
  ): void {
    const transition: ILifecycleTransitionProps = {
      from,
      to,
      timestamp: Date.now(),
      data,
    };

    this.transitions.push(transition);

    debugLog(`[Lifecycle] ${from} → ${to}`, data ? { data } : '');
  }

  private _initDebugger(): void {
    if (!this.debug) {
      return;
    }

    // Expose to window for debugging
    (window as any).__LIFECYCLE__ = {
      getCurrentStage: () => this.getCurrentStage(),
      getTransitions: () => this.getTransitions(),
      hasReached: (stage: LifecycleStage) => this.hasReached(stage),
      getStageData: (stage: LifecycleStage) => this.getStageData(stage),
    };

    debugLog('[Lifecycle] Debug mode enabled. Access via window.__LIFECYCLE__');
  }
}

export const lifecycle = LifecycleManager.instance;
