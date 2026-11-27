import { ServiceWorkerMessage } from '../core/constants';
import type {
  RuntimeMessagePayload,
  RuntimeMessageResponse,
} from '../core/type';
import type { SidePanelLifecycle } from '../lifecycle';
import type { TabState } from '../state';
import {
  createOkResponse,
  getSenderWindowId,
  runAsyncHandler,
} from './runtimeMessageHelpers';

type RuntimeMessageHandlerDeps = {
  tabState: TabState;
  sidePanelLifecycle: SidePanelLifecycle;
};

function handleGetWindowId(
  sender: chrome.runtime.MessageSender,
  sendResponse: (response?: RuntimeMessageResponse<unknown>) => void,
): boolean {
  const windowId = getSenderWindowId(sender);
  if (windowId != null) {
    console.log('handleGetWindowId > windowId', windowId);
    sendResponse(createOkResponse(windowId));
    return false;
  }

  chrome?.tabs?.query({ active: true, lastFocusedWindow: true }, ([tab]) => {
    if (chrome?.runtime?.lastError) console.error(chrome.runtime.lastError);
    sendResponse(createOkResponse(tab?.windowId ?? null));
  });
  return true;
}

function handleOpenSidePanel(
  msg: RuntimeMessagePayload,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response?: RuntimeMessageResponse<unknown>) => void,
  deps: RuntimeMessageHandlerDeps,
): boolean {
  const windowId = getSenderWindowId(sender);
  if (windowId == null) return false;

  if (sender.tab?.id != null) {
    deps.tabState.setActiveTab(windowId, sender.tab.id);
  }

  return runAsyncHandler(async () => {
    await deps.sidePanelLifecycle.openSidePanel(windowId, {
      isOpenFromCMS: msg.isOpenFromCMS,
      hasLoading: msg.hasLoading,
    });
    return 'Side panel opened!';
  }, sendResponse);
}

function handleCloseSidePanel(
  msg: RuntimeMessagePayload,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response?: RuntimeMessageResponse<unknown>) => void,
  sidePanelLifecycle: SidePanelLifecycle,
): boolean {
  const windowId = getSenderWindowId(sender);
  if (windowId == null) return false;

  const isPlayGuide =
    msg.from === ServiceWorkerMessage.CLOSE_SIDE_PANEL_PLAY_GUIDE;
  return runAsyncHandler(
    () => sidePanelLifecycle.disconnectSidePanel(windowId, isPlayGuide),
    sendResponse,
  );
}

export function createRuntimeMessageHandler(deps: RuntimeMessageHandlerDeps) {
  return (
    msg: RuntimeMessagePayload,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: RuntimeMessageResponse<unknown>) => void,
  ): boolean | void => {
    console.log('createRuntimeMessageHandler', msg, sender, sendResponse, deps);
    if (!msg?.from) return false;

    switch (msg.from) {
      case ServiceWorkerMessage.GET_WINDOW_ID:
        return handleGetWindowId(sender, sendResponse);
      case ServiceWorkerMessage.OPEN_SIDE_PANEL:
        return handleOpenSidePanel(msg, sender, sendResponse, deps);
      case ServiceWorkerMessage.CLOSE_SIDE_PANEL:
      case ServiceWorkerMessage.CLOSE_SIDE_PANEL_PLAY_GUIDE:
        return handleCloseSidePanel(
          msg,
          sender,
          sendResponse,
          deps.sidePanelLifecycle,
        );
      default:
        return false;
    }
  };
}
