import { SameOriginIframeObserver } from './SameOriginIframeObserver';
import { CrossOriginIframeObserver } from './CrossOriginIframeObserver';
// import { DeviceEventMediator } from '../mediator/InputDeviceMediator';

// Models
import { IFrameObserverProps } from '@/models/DomInputTypes';

export class IframeRegistry {
  private registry = new Map<HTMLIFrameElement, IFrameObserverProps>();
  private observerTimer: number | null = null;
  private mutationObserver: MutationObserver | null = null;

  constructor(private mediator: any /* DeviceEventMediator */) {
    this.observeMutations();
    this.registerExistingIframes();
  }

  /** Register existing iframes on init */
  private registerExistingIframes(): void {
    document
      .querySelectorAll('iframe')
      .forEach((iframe) => this.register(iframe));
  }

  /** Observe DOM changes and debounce registrations */
  private observeMutations(): void {
    this.mutationObserver = new MutationObserver(() => {
      if (this.observerTimer) {
        window.clearTimeout(this.observerTimer);
      }
      this.observerTimer = window.setTimeout(() => {
        this.syncIframes();
      }, 150);
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private syncIframes(): void {
    const all = Array.from(document.querySelectorAll('iframe'));
    const known = Array.from(this.registry.keys());

    // Add new
    all.forEach((iframe) => {
      if (!this.registry.has(iframe)) {
        this.register(iframe);
      }
    });

    // Remove missing
    known.forEach((iframe) => {
      if (!iframe.isConnected) {
        this.unregister(iframe);
      }
    });
  }

  /** Safe register with lazy-load support */
  register(iframe: HTMLIFrameElement): void {
    // Prevent duplicate registration
    if (this.registry.has(iframe)) {
      return;
    }

    const observer = this.createObserver(iframe);

    const initObserve = () => {
      observer.observe(iframe);
      iframe.removeEventListener('load', initObserve);
    };

    // Delay if lazy-loaded
    if (!iframe.contentWindow) {
      iframe.addEventListener('load', initObserve);
    } else {
      initObserve();
    }

    this.registry.set(iframe, observer);
  }

  private createObserver(iframe: HTMLIFrameElement): IFrameObserverProps {
    try {
      // Factory Pattern: Create appropriate strategy
      const doc = iframe.contentDocument;
      if (doc) {
        return new SameOriginIframeObserver((t) =>
          this.mediator.notify('iframe', t)
        );
      }
    } catch (_) {}

    // fallback
    return new CrossOriginIframeObserver(
      (t) => this.mediator.notify('iframe', t),
      () => this.mediator.getType()
    );
  }

  unregister(iframe: HTMLIFrameElement): void {
    const observer = this.registry.get(iframe);
    if (observer) {
      observer.disconnect();
      this.registry.delete(iframe);
    }
  }

  cleanup(): void {
    this.mutationObserver?.disconnect();
    this.registry.forEach((o) => o.disconnect());
    this.registry.clear();
  }

  size(): number {
    return this.registry.size;
  }
}
