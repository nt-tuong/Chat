import { useDebounce } from '@/hooks/useDebounce';
import { GHtmlHelper } from '../..';
import { ContextChecks } from '../../StackingContexts/ContextChecks';

export class CustomMutationObserver {
  private readonly DELAY_MS = 200; // Throttle 200ms

  // props
  private observers: MutationObserver[] = [];
  private callback: (() => void) | null = null;
  private abortController: AbortController | null = null;

  setCallback(callbackInit: (() => void) | null) {
    this.callback = callbackInit;
  }

  private observerCallback() {
    if (this.callback) {
      this.setUp();
      this.callback();
    } else {
      this.clear();
    }
  }

  clear() {
    // Clear all event listeners
    this.abortController?.abort();

    // Clear all observers
    this.observers.forEach((o) => o.disconnect());

    this.observers = [];
    this.abortController = null;
  }

  private addEventHandler(
    contentWindow: Window | null,
    signal: AbortSignal | null
  ) {
    if (!contentWindow || !this.observerCallback) {
      return;
    }
    contentWindow.addEventListener('scroll', this.observerCallback.bind(this), {
      capture: true,
      signal: signal ?? undefined,
    });

    contentWindow.addEventListener('resize', this.observerCallback.bind(this), {
      capture: true,
      signal: signal ?? undefined,
    });
  }

  /**
   * Create and return a MutationObserver instance
   * @param observerCb The callback for mutations
   * @returns A new MutationObserver instance
   */
  private createObserver(observerCb: () => void): MutationObserver {
    return new MutationObserver((mutationsList) => {
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as HTMLElement;
              if (!ContextChecks.isElementPlugin(element)) {
                observerCb();
              }
            }
          });
        } else if (mutation.type === 'attributes') {
          const element = mutation.target as HTMLElement;
          if (!ContextChecks.isElementPlugin(element)) {
            observerCb();
          }
        }
      }
    });
  }

  private setUpDebounce = useDebounce(() => {
    if (!this.observerCallback) {
      return;
    }
    this.clear();
    this.abortController = new AbortController();
    const { signal } = this.abortController;
    const config: MutationObserverInit = {
      attributeFilter: ['style', 'class', 'id'],
      attributes: true,
      childList: true,
      subtree: true,
    };

    // Document observer
    const documentObserver = this.createObserver(
      this.observerCallback.bind(this)
    );
    documentObserver.observe(document.body.parentNode ?? document.body, config);
    this.observers.push(documentObserver);

    // Add event window
    window.addEventListener('scroll', this.observerCallback.bind(this), {
      capture: true,
      signal,
    });

    window.addEventListener('resize', this.observerCallback.bind(this), {
      capture: true,
      signal,
    });

    // Add event to visualViewport
    if (window.visualViewport) {
      window.visualViewport.addEventListener(
        'scroll',
        this.observerCallback.bind(this),
        { capture: true, signal }
      );

      window.visualViewport.addEventListener(
        'resize',
        this.observerCallback.bind(this),
        { capture: true, signal }
      );
    }

    // Iframe observers
    const setMutationIframe = (
      contentWindow: Window | null = window,
      signalProps: AbortSignal
    ) => {
      if (!contentWindow) {
        return;
      }

      const iframes = contentWindow.document.querySelectorAll('iframe');
      iframes.forEach((iframe) => {
        try {
          // Check whether having access to iframe or not
          if (!GHtmlHelper.canAccessIFrame(iframe)) {
            return;
          }
          if (!this.observerCallback) {
            return;
          }

          // When iframe reloads, check whether element is on screen or not
          iframe.addEventListener('load', this.observerCallback.bind(this), {
            capture: true,
            signal: signalProps,
          });

          // Get content iframe
          const iframeDoc =
            iframe.contentDocument || iframe.contentWindow?.document;

          // Check if iframe's content contains current step element or not
          if (iframeDoc) {
            const iframeObserver = this.createObserver(
              this.observerCallback.bind(this)
            );
            iframeObserver.observe(
              iframeDoc.body.parentNode ?? iframeDoc.body,
              config
            );
            this.observers.push(iframeObserver);
          }

          this.addEventHandler(iframe.contentWindow, signalProps);
          setMutationIframe(iframe.contentWindow, signalProps);
        } catch (error) {
          // If error then end mutation
          console.error(error);
        }
      });
    };

    setMutationIframe(window, signal);
  }, this.DELAY_MS);

  /**
   * Set up observers for document and iframe
   */
  setUp() {
    this.setUpDebounce();
  }
}

// Singleton instance
export const customMutationObserver = new CustomMutationObserver();
