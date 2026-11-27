import type { TabState } from '../state';

export interface TabUpdateCoalescerOptions {
  delayMs: number;
  tabState: TabState;
  onFlush: (tab: chrome.tabs.Tab) => void;
}

export interface TabUpdateCoalescer {
  schedule(tab: chrome.tabs.Tab): void;
  cancel(windowId: number): void;
  cancelAll(): void;
}

/**
 * Trailing coalesce: keep only the latest tab snapshot per window and flush after
 * a quiet period. Prefer this over naive debounce on individual fields because
 * Chrome emits title/complete/url as separate onUpdated events.
 */
export function createTabUpdateCoalescer(
  options: TabUpdateCoalescerOptions,
): TabUpdateCoalescer {
  const pendingByWindowId = new Map<number, chrome.tabs.Tab>();
  const timersByWindowId = new Map<number, ReturnType<typeof setTimeout>>();

  function flush(windowId: number): void {
    timersByWindowId.delete(windowId);

    const tab = pendingByWindowId.get(windowId);
    if (!tab?.id) {
      pendingByWindowId.delete(windowId);
      return;
    }

    if (tab.id !== options.tabState.getActiveTabId(windowId)) {
      pendingByWindowId.delete(windowId);
      return;
    }

    if (tab.status !== 'complete') {
      return;
    }

    pendingByWindowId.delete(windowId);
    options.onFlush(tab);
  }

  function scheduleFlush(windowId: number): void {
    const existingTimer = timersByWindowId.get(windowId);
    if (existingTimer != null) {
      clearTimeout(existingTimer);
    }

    timersByWindowId.set(
      windowId,
      setTimeout(() => flush(windowId), options.delayMs),
    );
  }

  return {
    schedule(tab) {
      const windowId = tab.windowId;
      if (windowId == null || tab.id == null) return;

      pendingByWindowId.set(windowId, tab);
      scheduleFlush(windowId);
    },

    cancel(windowId) {
      const timer = timersByWindowId.get(windowId);
      if (timer != null) {
        clearTimeout(timer);
      }
      timersByWindowId.delete(windowId);
      pendingByWindowId.delete(windowId);
    },

    cancelAll() {
      timersByWindowId.forEach((timer) => clearTimeout(timer));
      timersByWindowId.clear();
      pendingByWindowId.clear();
    },
  };
}

export function isRelevantTabUpdate(
  tab: chrome.tabs.Tab,
  changeInfo: chrome.tabs.OnUpdatedInfo,
): boolean {
  return (
    tab.status === chrome.tabs.TabStatus.COMPLETE ||
    changeInfo.title !== undefined
  );
}
