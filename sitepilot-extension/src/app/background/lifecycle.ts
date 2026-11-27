import { setWindowIsOpenSidePanel } from './utils/windowCommonFunctions';
import {
  CONTEXT_MENU_ID,
  CONTEXT_MENU_TITLE,
  CMS_QUERY_PARAM,
  KEEP_ALIVE_INTERVAL_MS,
  resetState,
  resetStateWhenClose,
  SIDE_PANEL_LOADING_PATH,
  SIDE_PANEL_PATH,
  TAB_UPDATE_COALESCE_MS,
} from './core/constants';
import type { OpenSidePanelOptions } from './core/type';
import type { MessageDebouncer } from './messaging/messageDeliverer';
import type { SiteMessageMediator } from './mediator/siteMessageMediator';
import type { SidePanelState, TabState } from './state';
import {
  createTabUpdateCoalescer,
  isRelevantTabUpdate,
} from './utils/tabUpdateCoalescer';

export interface SidePanelLifecycle {
  openSidePanel(
    windowId: number,
    options?: OpenSidePanelOptions,
    callback?: () => void,
  ): Promise<void>;
  disconnectSidePanel(windowId: number, isPlayGuide?: boolean): Promise<void>;
}

export function createSidePanelLifecycle(deps: {
  sidePanelState: SidePanelState;
  messageDebouncer: MessageDebouncer;
  siteMessageMediator: SiteMessageMediator;
}): SidePanelLifecycle {
  const { sidePanelState, messageDebouncer, siteMessageMediator } = deps;

  return {
    openSidePanel(windowId, options = {}, callback) {
      const { isOpenFromCMS = false, hasLoading = false } = options;
      sidePanelState.setHasLoading(hasLoading);
      setWindowIsOpenSidePanel(windowId, true);

      return new Promise((resolve) => {
        let panelPath = hasLoading ? SIDE_PANEL_LOADING_PATH : SIDE_PANEL_PATH;
        if (isOpenFromCMS) panelPath += `?${CMS_QUERY_PARAM}`;

        console.log('openSidePanel > panelPath', panelPath);
        chrome?.sidePanel?.setOptions(
          { path: panelPath, enabled: true },
          () => {
            chrome?.sidePanel?.open({ windowId }).then(() => {
              messageDebouncer.clearAll();
              callback?.();
              resolve();
            });
          },
        );
      });
    },

    async disconnectSidePanel(windowId, isPlayGuide = false) {
      await setWindowIsOpenSidePanel(windowId, false);

      const panelPath = sidePanelState.hasLoading
        ? SIDE_PANEL_LOADING_PATH
        : SIDE_PANEL_PATH;

      await chrome?.sidePanel?.setOptions({
        path: panelPath,
        enabled: false,
        tabId: windowId,
      });

      sidePanelState.clearAll();
      messageDebouncer.clearAll();
      siteMessageMediator.broadcastResetToMain(
        isPlayGuide ? resetState : resetStateWhenClose,
      );
    },
  };
}

export function registerTabLifecycleListeners(
  tabState: TabState,
  siteMessageMediator: SiteMessageMediator,
): void {
  const tabUpdateCoalescer = createTabUpdateCoalescer({
    delayMs: TAB_UPDATE_COALESCE_MS,
    tabState,
    onFlush: (tab) => siteMessageMediator.onTabUpdated(tab),
  });

  chrome?.tabs?.onActivated?.addListener(({ windowId, tabId }) => {
    // console.log(
    //   'chrome?.tabs?.onActivated?.addListener > ' + new Date().toISOString(),
    //   windowId,
    //   tabId,
    // );
    tabUpdateCoalescer.cancel(windowId);
    tabState.setActiveTab(windowId, tabId);
    siteMessageMediator.onTabActivated(windowId, tabId);
  });

  chrome?.tabs?.onAttached?.addListener((tabId, attachInfo) => {
    // console.log(
    //   'chrome?.tabs?.onAttached?.addListener > ' + new Date().toISOString(),
    //   tabId,
    //   attachInfo,
    // );
    tabUpdateCoalescer.cancel(attachInfo.newWindowId);
    tabState.setActiveTab(attachInfo.newWindowId, tabId);
    siteMessageMediator.onTabAttached(attachInfo.newWindowId, tabId);
  });

  chrome?.tabs?.onUpdated?.addListener((_tabId, changeInfo, tab) => {
    const isActiveTab = tab.id === tabState.getActiveTabId(tab.windowId);
    if (!isActiveTab || !isRelevantTabUpdate(tab, changeInfo)) return;
    tabUpdateCoalescer.schedule(tab);
  });
}

let keepAliveIntervalId: ReturnType<typeof setInterval> | null = null;

export function startKeepAlive(): void {
  if (keepAliveIntervalId != null) return;
  keepAliveIntervalId = setInterval(
    chrome?.runtime?.getPlatformInfo,
    KEEP_ALIVE_INTERVAL_MS,
  );
}

export function registerKeepAliveOnStartup(): void {
  chrome?.runtime?.onStartup?.addListener(startKeepAlive);
}

export function registerSidePanelUiListeners(
  sidePanelLifecycle: SidePanelLifecycle,
): void {
  chrome?.action?.onClicked?.addListener((tab) => {
    if (tab?.windowId) void sidePanelLifecycle.openSidePanel(tab.windowId);
  });
}

function createContextMenu(): void {
  chrome?.contextMenus?.create({
    id: CONTEXT_MENU_ID,
    title: CONTEXT_MENU_TITLE,
    contexts: ['all'],
  });
}

export function registerContextMenuListeners(
  sidePanelLifecycle: SidePanelLifecycle,
): void {
  chrome?.runtime?.onInstalled?.addListener(() => {
    createContextMenu();
  });

  chrome?.contextMenus?.onClicked?.addListener((info, tab) => {
    if (info.menuItemId === CONTEXT_MENU_ID && tab?.windowId) {
      void sidePanelLifecycle.openSidePanel(tab.windowId);
    }
  });
}
