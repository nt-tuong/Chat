import { createServiceWorker } from './bootstrap/createServiceWorker';

createServiceWorker();

// Export cho những chỗ khác sử dụng
export { createServiceWorker } from './bootstrap/createServiceWorker';
export type { ServiceWorkerContext } from './bootstrap/createServiceWorker';
export { generatePortName } from './messaging/messageDeliverer';
export { Site, ServiceWorkerMessage } from './core/constants';
export { ROUTING_RULES, resolvePortTargets } from './core/routing';
export type {
  ISiteMessage,
  MessageData,
  PartialGlobalState,
} from './core/type';
export { SiteMessageMediator } from './mediator/siteMessageMediator';
