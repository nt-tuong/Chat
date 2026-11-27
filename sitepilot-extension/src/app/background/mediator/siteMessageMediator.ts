import type { ISiteMessage, PartialGlobalState } from '../core/type';
import { Site } from '../core/constants';
import { resolvePortTargets } from '../core/routing';
import type { DeliveryOptions } from '../core/routing';
import type { PortRegistry } from '../connection/portRegistry';
import type { MessageDeliverer } from '../messaging/messageDeliverer';
import type { SidePanelState, TabState } from '../state';

export interface SiteMessageMediatorDeps {
  portRegistry: PortRegistry;
  tabState: TabState;
  sidePanelState: SidePanelState;
  messageDeliverer: MessageDeliverer;
  resetState: PartialGlobalState;
  resetStateWhenClose: PartialGlobalState;
}

export class SiteMessageMediator {
  constructor(private readonly deps: SiteMessageMediatorDeps) {}

  notifyFromPort(message: ISiteMessage, senderPort: chrome.runtime.Port): void {
    console.log('notifyFromPort > message', message);
    console.log('notifyFromPort > senderPort', senderPort);
    const targets = resolvePortTargets(message, senderPort, this.deps.tabState);
    const options: DeliveryOptions = {
      isSync: message.isSync,
      fromSite: message.fromSite ?? message.site,
    };

    targets.forEach((target) => {
      this.deps.messageDeliverer.deliverMessage({
        from: options.fromSite ?? message.site,
        to: target,
        windowId: message.windowId,
        data: message.data,
        isSync: options.isSync,
      });
    });
  }

  onTabActivated(windowId: number, tabId: number): void {
    if (!this.deps.sidePanelState.isRunning(windowId)) {
      this.resetMainPortForTab(tabId);
      return;
    }

    if (this.deps.portRegistry.getMainPortForTab(tabId)) {
      console.log('onTabActivated > deliverMessage > getMainPortForTab 1111');
      this.deps.messageDeliverer.deliverMessage({
        from: Site.MAIN,
        to: Site.SIDE_PANEL,
        windowId,
        data: {},
        isSync: true,
      });
    }

    chrome?.tabs?.get(tabId, (tab) => {
      if (!this.deps.sidePanelState.isRunning(tab.windowId)) return;
      console.log(
        'onTabActivated > deliverMessage > getMainPortForTab 12312312312',
      );

      this.deps.messageDeliverer.deliverMessage({
        from: Site.MAIN,
        to: Site.SIDE_PANEL,
        windowId: tab.windowId,
        data: { currentTabInfo: { url: tab.url ?? '', name: tab.title ?? '' } },
      });
    });
  }

  onTabAttached(windowId: number, tabId: number): void {
    if (!this.deps.sidePanelState.isRunning(windowId)) return;
    const port = this.deps.portRegistry.getMainPortForTab(tabId);
    if (port) this.resetMainPort(port);
  }

  onTabUpdated(tab: chrome.tabs.Tab): void {
    if (this.deps.sidePanelState.isRunning(tab.windowId)) {
      this.deps.messageDeliverer.deliverMessage({
        from: Site.MAIN,
        to: Site.SIDE_PANEL,
        windowId: tab.windowId,
        data: { currentTabInfo: { url: tab.url ?? '', name: tab.title ?? '' } },
      });
    }

    this.deps.messageDeliverer.deliverMessage({
      from: Site.MAIN,
      to: Site.MAIN,
      windowId: tab.windowId,
      data: {
        mainCurrentTabInfo: { url: tab.url ?? '', name: tab.title ?? '' },
      },
    });
  }

  broadcastResetToMain(data: PartialGlobalState): void {
    this.deps.messageDeliverer.broadcastMessage(Site.MAIN, data);
  }

  private resetMainPort(port: chrome.runtime.Port): void {
    this.deps.messageDeliverer.dispatchMessage(
      Site.MAIN,
      this.deps.resetState,
      port,
      {
        isReset: true,
      },
    );
  }

  private resetMainPortForTab(tabId: number): void {
    const port = this.deps.portRegistry.getMainPortForTab(tabId);
    if (port) this.resetMainPort(port);
  }
}
