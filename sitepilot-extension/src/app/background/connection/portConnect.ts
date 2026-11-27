import type { ISiteMessage } from '../core/type';
import { Site } from '../core/constants';
import { parseWindowIdFromPortName } from '../messaging/messageDeliverer';
import type { PortRegistry } from './portRegistry';
import type { MessageDebouncer } from '../messaging/messageDeliverer';
import type { SidePanelState } from '../state';
import type { SiteMessageMediator } from '../mediator/siteMessageMediator';

export interface PortConnectDeps {
  portRegistry: PortRegistry;
  sidePanelState: SidePanelState;
  siteMessageMediator: SiteMessageMediator;
  messageDebouncer: MessageDebouncer;
  onSidePanelDisconnect: (windowId: number) => void;
}

function deliverPendingMessage(
  port: chrome.runtime.Port,
  portRegistry: PortRegistry,
): void {
  const pendingMessage = portRegistry.getPending(port.name);
  if (!pendingMessage) return;

  queueMicrotask(() => {
    try {
      port.postMessage(pendingMessage);
    } catch {
      portRegistry.setPending(port.name, pendingMessage);
      return;
    }
    portRegistry.setPending(port.name, null);
  });
}

/** Single owner of chrome.runtime.onConnect */
export function registerPortConnectListener(deps: PortConnectDeps): void {
  console.log('registerPortConnectListener', deps);
  chrome?.runtime?.onConnect?.addListener((port) => {
    console.log('chrome?.runtime?.onConnect?.addListener', port);
    const {
      portRegistry,
      sidePanelState,
      siteMessageMediator,
      messageDebouncer,
    } = deps;

    console.log('portRegistry', portRegistry);

    portRegistry.addPort(port);

    const windowId = parseWindowIdFromPortName(port.name);

    if (port.name.includes(Site.SIDE_PANEL) && windowId != null) {
      sidePanelState.markRunning(windowId);
      port.onDisconnect.addListener(() => deps.onSidePanelDisconnect(windowId));
    }

    if (port.name.includes(Site.MAIN) && port.sender?.tab?.id != null) {
      portRegistry.setMainPortForTab(port.sender.tab.id, port);
    }

    if (port.name.includes(Site.CMS) && windowId != null) {
      portRegistry.setCmsPort(windowId, port);
      port.onDisconnect.addListener(() => {
        portRegistry.removeCmsPort(windowId);
        portRegistry.cleanupPortTracking(port.name);
      });
    }

    port.onDisconnect.addListener(() => {
      portRegistry.cleanupPortTracking(port.name);
      portRegistry.removePort(port);
      messageDebouncer.pruneEmptyPorts((name) => portRegistry.getPorts(name));
    });

    deliverPendingMessage(port, portRegistry);

    port.onMessage.addListener((rawMessage) => {
      siteMessageMediator.notifyFromPort(rawMessage as ISiteMessage, port);
    });
  });
}
