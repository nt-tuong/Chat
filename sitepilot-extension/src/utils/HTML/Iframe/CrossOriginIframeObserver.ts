import { IFrameObserverProps, TPointerType } from '@/models/DomInputTypes';

export class CrossOriginIframeObserver implements IFrameObserverProps {
  private readonly THROTTLE_MS = 200;
  private iframe: HTMLIFrameElement | null = null;
  private inputType: TPointerType = null;
  private abortController: AbortController | null = null;
  private checkInterval: number | null = null;

  constructor(
    private onInputTypeChange: (
      type: TPointerType,
      iframe: HTMLIFrameElement
    ) => void,
    private getLastKnownType: () => TPointerType
  ) {}

  observe(iframe: HTMLIFrameElement): void {
    this.iframe = iframe;
    this.abortController = new AbortController();
    const { signal } = this.abortController;

    // Strategy: Track hover + focus/blur
    const handleMouseEnter = () => {
      this.startFocusCheck();
    };

    const handleMouseLeave = () => {
      this.stopFocusCheck();
    };

    iframe.addEventListener('mouseenter', handleMouseEnter, {
      passive: true,
      signal,
    });
    iframe.addEventListener('mouseleave', handleMouseLeave, {
      passive: true,
      signal,
    });

    // Detect click on iframe
    iframe.addEventListener(
      'mousedown',
      () => {
        // Assume last known input type
        const lastKnown = this.getLastKnownType();
        if (lastKnown && lastKnown !== this.inputType) {
          this.inputType = lastKnown;
          this.onInputTypeChange(this.inputType, iframe);
        }
      },
      { passive: true, signal }
    );
  }

  private startFocusCheck(): void {
    if (this.checkInterval) {
      return;
    }

    this.checkInterval = window.setInterval(() => {
      // If document lost focus, likely interacting with iframe
      if (!document.hasFocus()) {
        const lastKnown = this.getLastKnownType();
        if (lastKnown && lastKnown !== this.inputType && this.iframe) {
          this.inputType = lastKnown;
          this.onInputTypeChange(this.inputType, this.iframe);
        }
      }
    }, this.THROTTLE_MS);
  }

  private stopFocusCheck(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  disconnect(): void {
    this.abortController?.abort();
    this.abortController = null;
    this.stopFocusCheck();
    this.iframe = null;
  }

  getInputType(): TPointerType {
    return this.inputType;
  }
}
