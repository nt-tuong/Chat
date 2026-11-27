import type { MessageData } from '../core/type';
import { RESPONSE_STATUS, Site } from '../core/constants';
import type { ExternalMessageRequest } from '../core/type';
import { generatePortName } from '../messaging/messageDeliverer';
import type { DeliverMessageParams } from '../messaging/messageDeliverer';
import type { PortRegistry } from '../connection/portRegistry';
import type { SidePanelState } from '../state';

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  return tab;
}

function validateExternalOrigin(sender: chrome.runtime.MessageSender): boolean {
  if (!process.env.CMS_DOMAIN || !sender.origin) return false;
  return process.env.CMS_DOMAIN.includes(sender.origin);
}

function processExternalMessageData(request: ExternalMessageRequest) {
  try {
    if (!request)
      return {
        status: RESPONSE_STATUS.ERROR,
        data: null as MessageData | null,
      };
    if (request.data) {
      return {
        status: RESPONSE_STATUS.OK,
        data: structuredClone(request.data),
      };
    }
    return { status: RESPONSE_STATUS.OK, data: null as MessageData | null };
  } catch (error) {
    console.error('Error processing external message:', error);
    return { status: RESPONSE_STATUS.ERROR, data: null as MessageData | null };
  }
}

async function forwardMessageToMainOrSidePanel(
  data: MessageData,
  deps: {
    sidePanelState: SidePanelState;
    portRegistry: PortRegistry;
    deliverMessage: (params: DeliverMessageParams) => void;
  },
): Promise<void> {
  const tab = await getActiveTab();
  if (!tab?.windowId || !tab.id) return;

  const windowId = tab.windowId;
  const isSidePanelOpen = deps.sidePanelState.isRunning(windowId);
  const mainPort =
    deps.portRegistry.getMainPortForTab(tab.id) ??
    deps.portRegistry.getPorts(generatePortName(Site.MAIN, windowId))?.[0];

  if (data.shouldOpenSidePanel && !isSidePanelOpen && mainPort) {
    deps.deliverMessage({
      from: Site.EXTERNAL,
      to: Site.MAIN,
      windowId,
      data: { ...data },
    });
  } else if (isSidePanelOpen) {
    deps.deliverMessage({
      from: Site.EXTERNAL,
      to: Site.SIDE_PANEL,
      windowId,
      data: { ...data },
    });
  }
}

export function createExternalMessageHandler(deps: {
  sidePanelState: SidePanelState;
  portRegistry: PortRegistry;
  deliverMessage: (params: DeliverMessageParams) => void;
}) {
  return (
    request: ExternalMessageRequest,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ): boolean | void => {
    console.log(
      'createExternalMessageHandler',
      request,
      sender,
      sendResponse,
      deps,
    );
    if (!validateExternalOrigin(sender)) return false;

    const { status, data } = processExternalMessageData(request);
    sendResponse({ status, data });

    if (data) void forwardMessageToMainOrSidePanel(data, deps);
    return true;
  };
}
