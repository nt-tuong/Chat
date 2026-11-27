import { IFrameObserverProps, TPointerType } from '@/models/DomInputTypes';

export class SameOriginIframeObserver implements IFrameObserverProps {
  private iframe: HTMLIFrameElement | null = null;
  private inputType: TPointerType = null;
  private abortController: AbortController | null = null;
  private messageHandler: ((event: MessageEvent) => void) | null = null;

  constructor(
    private onInputTypeChange: (
      type: TPointerType,
      iframe: HTMLIFrameElement
    ) => void
  ) {}

  observe(iframe: HTMLIFrameElement): void {
    this.iframe = iframe;
    this.abortController = new AbortController();

    // Wait for iframe load
    const handleLoad = () => {
      this.injectDetectorScript();
      this.setupMessageListener();
    };

    if (iframe.contentDocument?.readyState === 'complete') {
      handleLoad();
    } else {
      iframe.addEventListener('load', handleLoad, {
        once: true,
        signal: this.abortController.signal,
      });
    }
  }

  private injectDetectorScript(): void {
    if (!this.iframe) {
      return;
    }

    try {
      const iframeDoc = this.iframe.contentDocument;
      const iframeWindow = this.iframe.contentWindow;

      if (!iframeDoc || !iframeWindow) {
        return;
      }

      // Inject detection script
      const script = iframeDoc.createElement('script');
      script.textContent = `
        (function() {
          let currentInputType = null;
          
          const handlePointerEvent = (event) => {
            const typeMap = {
              mouse: 'mouse',
              touch: 'touch',
              pen: 'pen',
            };
            const newType = typeMap[event.pointerType] || null;
            
            if (newType !== currentInputType) {
              currentInputType = newType;
              window.parent.postMessage({
                type: 'IFRAME_INPUT_TYPE_CHANGE',
                inputType: newType,
                iframeId: '${this.getIframeId()}'
              }, '*');
            }
          };
          
          window.addEventListener('pointerdown', handlePointerEvent, { passive: true });
          window.addEventListener('pointermove', handlePointerEvent, { passive: true });
          window.addEventListener('pointerover', handlePointerEvent, { passive: true });
        })();
      `;

      iframeDoc.head.appendChild(script);
    } catch (error) {
      console.warn('Cannot inject script (cross-origin?):', error);
    }
  }

  private setupMessageListener(): void {
    this.messageHandler = (event: MessageEvent) => {
      if (event.data?.type === 'IFRAME_INPUT_TYPE_CHANGE') {
        const iframeId = event.data.iframeId;
        if (iframeId === this.getIframeId() && this.iframe) {
          this.inputType = event.data.inputType;
          this.onInputTypeChange(this.inputType, this.iframe);
        }
      }
    };

    window.addEventListener('message', this.messageHandler);
  }

  private getIframeId(): string {
    if (!this.iframe) {
      return '';
    }

    return (
      this.iframe.id || `iframe-${Math.random().toString(36).substr(2, 9)}`
    );
  }

  disconnect(): void {
    this.abortController?.abort();
    this.abortController = null;

    if (this.messageHandler) {
      window.removeEventListener('message', this.messageHandler);
      this.messageHandler = null;
    }

    this.iframe = null;
  }

  getInputType(): TPointerType {
    return this.inputType;
  }
}
