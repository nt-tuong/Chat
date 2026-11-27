import type { ISiteMessage } from '../core/type';
import type { MessageDebouncer } from '../messaging/messageDeliverer';

export function createPortRegistry(messageDebouncer: MessageDebouncer) {
  const connected = new Map<string, chrome.runtime.Port[]>();
  const byTabId = new Map<number, chrome.runtime.Port>();
  const byCmsWindowId = new Map<number, chrome.runtime.Port>();
  const pending = new Map<string, ISiteMessage | null>();

  return {
    connected,
    byTabId,
    byCmsWindowId,
    pending,

    addPort(port: chrome.runtime.Port): void {
      const existing = connected.get(port.name) ?? [];
      connected.set(port.name, [...existing, port]);
    },

    removePort(port: chrome.runtime.Port): void {
      const ports = connected.get(port.name);
      if (!ports) return;

      const next = ports.filter((p) => p !== port);
      if (next.length === 0) {
        connected.delete(port.name);
      } else {
        connected.set(port.name, next);
      }
    },

    getPorts(portName: string): chrome.runtime.Port[] | undefined {
      return connected.get(portName);
    },

    setMainPortForTab(tabId: number, port: chrome.runtime.Port): void {
      byTabId.set(tabId, port);
    },

    getMainPortForTab(tabId: number): chrome.runtime.Port | undefined {
      return byTabId.get(tabId);
    },

    setCmsPort(windowId: number, port: chrome.runtime.Port): void {
      byCmsWindowId.set(windowId, port);
    },

    getCmsPort(windowId: number): chrome.runtime.Port | undefined {
      return byCmsWindowId.get(windowId);
    },

    removeCmsPort(windowId: number): void {
      byCmsWindowId.delete(windowId);
    },

    getPending(portName: string): ISiteMessage | null | undefined {
      return pending.get(portName);
    },

    setPending(portName: string, message: ISiteMessage | null): void {
      pending.set(portName, message);
    },

    clearPending(portName: string): void {
      pending.set(portName, null);
    },

    cleanupPortTracking(portName: string): void {
      messageDebouncer.clearPort(portName);
      pending.set(portName, null);
    },
  };
}

export type PortRegistry = ReturnType<typeof createPortRegistry>;
