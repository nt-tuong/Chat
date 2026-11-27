/** Tracks active tab per window for MAIN port routing */
export function createTabState() {
  const activeTabIdByWindowId = new Map<number, number>();

  return {
    setActiveTab(windowId: number, tabId: number): void {
      activeTabIdByWindowId.set(windowId, tabId);
    },

    getActiveTabId(windowId: number): number | undefined {
      return activeTabIdByWindowId.get(windowId);
    },

    isActiveTab(windowId: number, tabId: number | undefined): boolean {
      if (tabId == null) return false;
      return activeTabIdByWindowId.get(windowId) === tabId;
    },
  };
}

/** Tracks which windows have an open side panel port */
export function createSidePanelState() {
  const runningByWindowId = new Map<number, boolean>();
  let hasLoading = false;

  return {
    markRunning(windowId: number): void {
      runningByWindowId.set(windowId, true);
    },

    isRunning(windowId: number): boolean {
      return runningByWindowId.get(windowId) === true;
    },

    clearAll(): void {
      runningByWindowId.clear();
    },

    setHasLoading(value: boolean): void {
      hasLoading = value;
    },

    get hasLoading(): boolean {
      return hasLoading;
    },
  };
}

export type TabState = ReturnType<typeof createTabState>;
export type SidePanelState = ReturnType<typeof createSidePanelState>;
