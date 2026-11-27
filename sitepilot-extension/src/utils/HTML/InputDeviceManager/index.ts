import { IframeRegistry } from '../Iframe/IframeRegistry';
import { frameEventBus } from '../mediator/FrameEventBus';

// Models
import {
  FRAME_TYPE,
  POINTER_TYPE,
  TInputSource,
  TPointerType,
} from '@/models/DomInputTypes';

class InputDeviceManager {
  private readonly THROTTLE_MS = 100; // Throttle 100ms

  // Props
  private lastUpdateTime = 0;
  private isInitialized = false;

  // Events
  private abortController: AbortController | null = null;

  // IFrames
  private iframeRegistry: IframeRegistry | null = null;

  constructor() {
    this.initialize();
  }

  private initialize() {
    if (this.isInitialized || typeof window === 'undefined') {
      return;
    }

    this.isInitialized = true;
    this.abortController = new AbortController();
    const { signal } = this.abortController;

    // // Initialize iframe registry
    // this.iframeRegistry = new IframeRegistry(this.mediator);

    // Setup main window events
    this.setupMainWindowEvents(signal);
  }

  private setupMainWindowEvents(signal: AbortSignal): void {
    const handlePointerEvent = (event: PointerEvent) => {
      const now = Date.now();
      if (now - this.lastUpdateTime < this.THROTTLE_MS) {
        return;
      }

      const typeMap: Record<string, TPointerType> = {
        mouse: POINTER_TYPE.MOUSE,
        touch: POINTER_TYPE.TOUCH,
        pen: POINTER_TYPE.PEN,
      };
      const newType = typeMap[event.pointerType] ?? null;

      // Event bus channel
      const props: TInputSource = {
        pointerType: newType,
        typeFrame: FRAME_TYPE.MAIN,
      };
      frameEventBus.notify(props);
    };

    const handleFocus = () => {
      // Re-check media query when window focus
      const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
      if (hasCoarsePointer) {
        // Event bus channel
        const props: TInputSource = {
          pointerType: POINTER_TYPE.TOUCH,
          typeFrame: FRAME_TYPE.MAIN,
        };
        frameEventBus.notify(props);
      }
    };

    window.addEventListener('pointerdown', handlePointerEvent, {
      passive: true,
      signal,
    });
    window.addEventListener('pointermove', handlePointerEvent, {
      passive: true,
      signal,
    });
    window.addEventListener('pointerover', handlePointerEvent, {
      passive: true,
      signal,
    });

    // Detect when focus is on window
    window.addEventListener('focus', handleFocus, { passive: true, signal });
  }

  private detectInitialInput(): TPointerType {
    // Better detection based on multiple signals
    const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const hasTouchSupport =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;

    if (hasCoarsePointer || hasTouchSupport) {
      return POINTER_TYPE.TOUCH;
    }

    return null;
  }

  detach(): void {
    if (!this.isInitialized || typeof window === 'undefined') {
      return;
    }

    // Abort all events
    this.abortController?.abort();
    this.abortController = null;

    // Unregister all iframes
    this.iframeRegistry?.cleanup();
    this.iframeRegistry = null;

    // Clear all subscribers
    frameEventBus.clear();

    // Reset state
    this.isInitialized = false;
  }

  reAttach(): void {
    this.detach();
    this.initialize();
  }

  reset(): void {
    this.lastUpdateTime = 0;

    //
    const props: TInputSource = {
      pointerType: this.detectInitialInput(),
      typeFrame: FRAME_TYPE.MAIN,
    };
    frameEventBus.notify(props);
  }

  getType() {
    return frameEventBus.getType();
  }

  isTouchDevice() {
    return frameEventBus.isTouchDevice();
  }

  isMouseDevice() {
    return frameEventBus.isMouseDevice();
  }

  isPenDevice() {
    return frameEventBus.isPenDevice();
  }

  isTouchOrPen() {
    return frameEventBus.isTouchOrPen();
  }

  isActive() {
    return this.isInitialized;
  }
}

// Singleton instance
export const inputDeviceManager = new InputDeviceManager();
