export class IframeObserver {
  private listeners = new Set<
    (iframe: HTMLIFrameElement, type: 'add' | 'remove') => void
  >();

  observe(root: Document | HTMLElement) {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node instanceof HTMLIFrameElement) {
            this.notify(node, 'add');
          }
        });
        m.removedNodes.forEach((node) => {
          if (node instanceof HTMLIFrameElement) {
            this.notify(node, 'remove');
          }
        });
      }
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  subscribe(
    listener: (iframe: HTMLIFrameElement, type: 'add' | 'remove') => void
  ) {
    this.listeners.add(listener);

    return () => this.listeners.delete(listener);
  }

  private notify(iframe: HTMLIFrameElement, type: 'add' | 'remove') {
    this.listeners.forEach((fn) => fn(iframe, type));
  }
}
