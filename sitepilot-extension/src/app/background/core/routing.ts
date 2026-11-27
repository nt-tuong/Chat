import { Site } from './constants';
import type { ISiteMessage } from './type';
import type { TabState } from '../state';

export interface RouteContext {
  windowId: number;
  senderTabId?: number;
  senderPort?: chrome.runtime.Port;
}

export interface DeliveryOptions {
  isSync?: boolean;
  fromSite?: Site;
}

interface RoutingRule {
  from: Site;
  to: Site | Site[];
  when?: (
    context: RouteContext,
    message: ISiteMessage,
    tabState: TabState,
  ) => boolean;
}

/** Declarative routing rules. EXTERNAL uses onMessageExternal separately. */
export const ROUTING_RULES: RoutingRule[] = [
  {
    from: Site.MAIN,
    to: Site.SIDE_PANEL,
    when: (context, message, tabState) =>
      tabState.isActiveTab(message.windowId, context.senderTabId),
  },
  { from: Site.SIDE_PANEL, to: Site.MAIN },
  { from: Site.CMS, to: Site.SIDE_PANEL },
];

export function resolvePortTargets(
  message: ISiteMessage,
  senderPort: chrome.runtime.Port,
  tabState: TabState,
): Site[] {
  const context: RouteContext = {
    windowId: message.windowId,
    senderTabId: senderPort.sender?.tab?.id,
    senderPort,
  };

  const targets: Site[] = [];

  for (const rule of ROUTING_RULES) {
    if (rule.from !== message.site) continue;
    if (rule.when && !rule.when(context, message, tabState)) continue;

    const destinations = Array.isArray(rule.to) ? rule.to : [rule.to];
    targets.push(...destinations);
  }

  return targets;
}
