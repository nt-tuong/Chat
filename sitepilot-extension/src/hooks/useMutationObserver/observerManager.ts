import { debugLog } from '@/utils';
import type {
  IObserverGroupProps,
  ISubscriberProps,
  IMutationObserverStatsProps,
} from './types';
import { serializeOptions, isNodeRelevant, isNodeInDOM } from './utils';

// Global observer groups storage
const observerGroups: Map<string, IObserverGroupProps> = new Map();

/**
 * Get or create observer group for given options
 */
export function getOrCreateObserverGroup(
  options: MutationObserverInit
): IObserverGroupProps {
  const optionsKey = serializeOptions(options);
  let group = observerGroups.get(optionsKey);

  if (!group) {
    const observer = new MutationObserver((mutationList) => {
      const g = observerGroups.get(optionsKey);
      if (!g) {
        return;
      }

      const subscriberMutations = new Map<number, MutationRecord[]>();

      mutationList.forEach((mutation) => {
        g.subscribers.forEach((subscriber, id) => {
          if (!subscriber.isActive) {
            return;
          }
          if (isNodeRelevant(mutation, subscriber.target)) {
            if (!subscriberMutations.has(id)) {
              subscriberMutations.set(id, []);
            }
            subscriberMutations.get(id)!.push(mutation);
          }
        });
      });

      subscriberMutations.forEach((mutations, subscriberId) => {
        const subscriber = g.subscribers.get(subscriberId);
        if (subscriber && subscriber.isActive) {
          // Safe state update
          try {
            subscriber.setMutations(mutations);
          } catch (error) {
            debugLog('Failed to update mutations state:', error);
          }

          // Safe callback execution
          subscriber.callbacks.forEach((cb) => {
            try {
              cb(mutations);
            } catch (error) {
              debugLog('MutationObserver callback error:', error);
            }
          });
        }
      });
    });

    group = { observer, options, subscribers: new Map() };
    observerGroups.set(optionsKey, group);
  }

  return group;
}

/**
 * Add subscriber to appropriate observer group
 */
export function addSubscriberToGroup(subscriber: ISubscriberProps): boolean {
  const group = getOrCreateObserverGroup(subscriber.options);
  group.subscribers.set(subscriber.id, subscriber);

  // Start observing if target is in DOM
  if (isNodeInDOM(subscriber.target)) {
    try {
      group.observer.observe(subscriber.target, subscriber.options);

      return true;
    } catch (error) {
      debugLog('[useMutationObserver] Failed to observe target:', error);

      return false;
    }
  } else {
    debugLog('[useMutationObserver] Target not in DOM at observation time');

    return false;
  }
}

/**
 * Remove subscriber from all groups and cleanup empty groups
 */
export function removeSubscriberFromGroups(subscriberId: number): void {
  observerGroups.forEach((group, key) => {
    if (group.subscribers.has(subscriberId)) {
      const subscriber = group.subscribers.get(subscriberId);
      if (subscriber) {
        subscriber.isActive = false;
      }

      group.subscribers.delete(subscriberId);

      if (group.subscribers.size === 0) {
        group.observer.disconnect();
        observerGroups.delete(key);
      }
    }
  });
}

/**
 * Get statistics about current observer groups
 */
export function getMutationObserverStats(): IMutationObserverStatsProps {
  const stats: IMutationObserverStatsProps = {
    groupCount: observerGroups.size,
    totalSubscribers: 0,
    activeSubscribers: 0,
    groups: [],
  };

  observerGroups.forEach((group, optionsKey) => {
    const activeCount = Array.from(group.subscribers.values()).filter(
      (s) => s.isActive
    ).length;

    stats.totalSubscribers += group.subscribers.size;
    stats.activeSubscribers += activeCount;
    stats.groups.push({
      optionsKey,
      subscriberCount: group.subscribers.size,
      activeCount,
      options: group.options,
    });
  });

  return stats;
}

/**
 * Cleanup all observer groups (useful for testing)
 */
export function cleanupAllObservers(): void {
  observerGroups.forEach((group) => {
    group.subscribers.forEach((subscriber) => {
      subscriber.isActive = false;
    });
    group.observer.disconnect();
  });
  observerGroups.clear();
}

/**
 * Force refresh all active observers
 */
export function refreshAllObservers(): number {
  let refreshed = 0;

  observerGroups.forEach((group) => {
    group.subscribers.forEach((subscriber) => {
      if (subscriber.isActive && isNodeInDOM(subscriber.target)) {
        try {
          group.observer.observe(subscriber.target, subscriber.options);
          refreshed++;
        } catch (error) {
          debugLog('[useMutationObserver] Failed to refresh observer:', error);
        }
      }
    });
  });

  return refreshed;
}

/**
 * Get observer group for specific options (for debugging)
 */
export function getObserverGroup(
  options: MutationObserverInit
): IObserverGroupProps | undefined {
  const optionsKey = serializeOptions(options);

  return observerGroups.get(optionsKey);
}
