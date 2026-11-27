import {
  SESSION_STORAGE_ACCESS_LEVEL,
  resetState,
  resetStateWhenClose,
} from '../core/constants';
import { createTabState, createSidePanelState } from '../state';
import {
  createMessageDebouncer,
  createMessageDeliverer,
} from '../messaging/messageDeliverer';
import { createPortRegistry } from '../connection/portRegistry';
import { registerPortConnectListener } from '../connection/portConnect';
import { SiteMessageMediator } from '../mediator/siteMessageMediator';
import {
  createSidePanelLifecycle,
  registerKeepAliveOnStartup,
  registerSidePanelUiListeners,
  registerContextMenuListeners,
  registerTabLifecycleListeners,
  startKeepAlive,
} from '../lifecycle';
import { createRuntimeMessageHandler } from '../handlers/runtimeMessages';
import { createExternalMessageHandler } from '../handlers/externalMessages';
import type {
  MessageDebouncer,
  MessageDeliverer,
} from '../messaging/messageDeliverer';
import type { PortRegistry } from '../connection/portRegistry';
import type { SidePanelLifecycle } from '../lifecycle';
import type { SidePanelState, TabState } from '../state';

export interface ServiceWorkerContext {
  tabState: TabState;
  sidePanelState: SidePanelState;
  portRegistry: PortRegistry;
  messageDebouncer: MessageDebouncer;
  messageDeliverer: MessageDeliverer;
  siteMessageMediator: SiteMessageMediator;
  sidePanelLifecycle: SidePanelLifecycle;
}

function registerSessionStorageAccess(): void {
  chrome?.storage?.session?.setAccessLevel({
    accessLevel: SESSION_STORAGE_ACCESS_LEVEL,
  });
}

export function createServiceWorker(): ServiceWorkerContext {
  const tabState = createTabState();
  const sidePanelState = createSidePanelState();
  const messageDebouncer = createMessageDebouncer();
  const portRegistry = createPortRegistry(messageDebouncer);

  const messageDeliverer = createMessageDeliverer({
    portRegistry,
    messageDebouncer,
    tabState,
  });

  const siteMessageMediator = new SiteMessageMediator({
    portRegistry,
    tabState,
    sidePanelState,
    messageDeliverer,
    resetState,
    resetStateWhenClose,
  });

  const sidePanelLifecycle = createSidePanelLifecycle({
    sidePanelState,
    messageDebouncer,
    siteMessageMediator,
  });

  startKeepAlive();
  registerKeepAliveOnStartup();
  registerSessionStorageAccess();
  registerSidePanelUiListeners(sidePanelLifecycle);
  registerContextMenuListeners(sidePanelLifecycle);

  registerPortConnectListener({
    portRegistry,
    sidePanelState,
    siteMessageMediator,
    messageDebouncer,
    onSidePanelDisconnect: (windowId) => {
      messageDebouncer.pruneEmptyPorts((name) => portRegistry.getPorts(name));
      void sidePanelLifecycle.disconnectSidePanel(windowId);
    },
  });

  chrome?.runtime?.onMessage?.addListener(
    createRuntimeMessageHandler({ tabState, sidePanelLifecycle })
  );

  chrome?.runtime?.onMessageExternal?.addListener(
    createExternalMessageHandler({
      sidePanelState,
      portRegistry,
      deliverMessage: messageDeliverer.deliverMessage,
    }),
  );

  registerTabLifecycleListeners(tabState, siteMessageMediator);

  return {
    tabState,
    sidePanelState,
    portRegistry,
    messageDebouncer,
    messageDeliverer,
    siteMessageMediator,
    sidePanelLifecycle,
  };
}
