import type {
  ISiteMessage,
  MessageData,
  PartialGlobalState,
} from '../core/type';
import {
  MESSAGE_DEBOUNCE_MS,
  PORT_NAME_WINDOW_ID_PATTERN,
  Site,
} from '../core/constants';
import type { PortRegistry } from '../connection/portRegistry';
import type { TabState } from '../state';

export function generatePortName(site: Site, windowId: number): string {
  return `${site}${windowId}`;
}

export function parseWindowIdFromPortName(portName: string): number | null {
  const match = portName.match(PORT_NAME_WINDOW_ID_PATTERN)?.[0];
  return match != null ? Number(match) : null;
}

export function createMessageDebouncer() {
  const lastSentMessageMap = new Map<
    string,
    { data: PartialGlobalState; timestamp: number }
  >();

  return {
    isDuplicate(portName: string, data: PartialGlobalState): boolean {
      const lastMessage = lastSentMessageMap.get(portName);
      if (!lastMessage) return false;

      const timeDiff = Date.now() - lastMessage.timestamp;
      return (
        timeDiff < MESSAGE_DEBOUNCE_MS &&
        JSON.stringify(data) === JSON.stringify(lastMessage.data)
      );
    },

    track(portName: string, data: PartialGlobalState): void {
      lastSentMessageMap.set(portName, { data, timestamp: Date.now() });
    },

    clearPort(portName: string): void {
      lastSentMessageMap.delete(portName);
    },

    clearAll(): void {
      lastSentMessageMap.clear();
    },

    pruneEmptyPorts(
      getPorts: (portName: string) => chrome.runtime.Port[] | undefined,
    ): void {
      Array.from(lastSentMessageMap.keys()).forEach((portName) => {
        const ports = getPorts(portName);
        if (!ports || ports.length === 0) {
          lastSentMessageMap.delete(portName);
        }
      });
    },
  };
}

export type MessageDebouncer = ReturnType<typeof createMessageDebouncer>;

export interface DispatchOptions {
  isSync?: boolean;
  isReset?: boolean;
  fromSite?: Site;
}

export interface DeliverMessageParams {
  from?: Site;
  to: Site;
  windowId: number;
  data: MessageData;
  isSync?: boolean;
}

export interface MessageDelivererDeps {
  portRegistry: PortRegistry;
  messageDebouncer: MessageDebouncer;
  tabState: TabState;
}

export function createMessageDeliverer(deps: MessageDelivererDeps) {
  const { portRegistry, messageDebouncer, tabState } = deps;

  function dispatchMessage(
    site: Site,
    data: PartialGlobalState,
    port: chrome.runtime.Port,
    options: DispatchOptions = {},
  ): boolean {
    const { isSync = false, isReset = false, fromSite } = options;
    const windowId = parseWindowIdFromPortName(port.name) ?? -1;

    const message: ISiteMessage = {
      site,
      portName: port.name,
      windowId,
      data: data as MessageData,
      isSync,
      fromSite,
    };

    if (!isReset && !isSync && messageDebouncer.isDuplicate(port.name, data)) {
      return false;
    }

    const canDeliver =
      port.name.includes(Site.SIDE_PANEL) ||
      (port.name.includes(Site.MAIN) &&
        tabState.isActiveTab(windowId, port.sender?.tab?.id)) ||
      isReset;

    if (!canDeliver) return false;

    try {
      port.postMessage(message);
      if (!isReset) messageDebouncer.track(port.name, data);
      if (isReset) port.disconnect();
      return true;
    } catch {
      portRegistry.setPending(port.name, message);
      return false;
    }
  }

  function sendPostMessageTo(
    site: Site,
    portName: string | null,
    windowId: number | null,
    data: MessageData,
    isSync = false,
    fromSite?: Site,
  ): void {
    if (!site) return;

    if (portName && windowId != null) {
      const pendingPayload: ISiteMessage = {
        site,
        portName,
        windowId,
        data,
        isSync,
        fromSite,
      };
      const ports = portRegistry.getPorts(portName);

      if (!ports || ports.length === 0) {
        portRegistry.setPending(portName, pendingPayload);
        return;
      }

      let wasDelivered = false;
      ports.forEach((port) => {
        if (dispatchMessage(site, data, port, { isSync, fromSite })) {
          wasDelivered = true;
        }
      });

      if (!wasDelivered && portName.includes(Site.MAIN)) {
        portRegistry.setPending(portName, pendingPayload);
      }
      return;
    }

    Array.from(portRegistry.connected.keys()).forEach((name) => {
      portRegistry.getPorts(name)?.forEach((port) => {
        dispatchMessage(site, data, port, { isSync, isReset: true, fromSite });
      });
    });
  }

  function deliverMessage(params: DeliverMessageParams): void {
    const { from, to, windowId, data, isSync = false } = params;
    console.log('deliverMessage > params', params);
    sendPostMessageTo(
      to,
      generatePortName(to, windowId),
      windowId,
      data,
      isSync,
      from,
    );
  }

  function broadcastMessage(
    to: Site,
    data: PartialGlobalState,
    from?: Site,
  ): void {
    sendPostMessageTo(to, null, null, data as MessageData, false, from);
  }

  return {
    dispatchMessage,
    sendPostMessageTo,
    deliverMessage,
    broadcastMessage,
  };
}

export type MessageDeliverer = ReturnType<typeof createMessageDeliverer>;
