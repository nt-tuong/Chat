import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type TMutationCallbackProps = (records: MutationRecord[]) => void;

type TSubscriberProps = {
  id: number;
  target: Node;
  options: MutationObserverInit;
  setMutations: React.Dispatch<React.SetStateAction<MutationRecord[]>>;
  callbacks: Set<TMutationCallbackProps>;
  isActive: boolean;
};

type TObserverGroupProps = {
  observer: MutationObserver;
  options: MutationObserverInit;
  subscribers: Map<number, TSubscriberProps>;
};

const IS_CONNECTED = 'isConnected';

const observerGroups: Map<string, TObserverGroupProps> = new Map();
let subIdCounter = 0;

// Debug mode
const DEBUG_MODE =
  typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

function debugLog(message: string, ...args: any[]) {
  if (DEBUG_MODE) {
    console.warn(`[useMutationObserver] ${message}`, ...args);
  }
}

//  Normalize options to keys
function serializeOptions(options: MutationObserverInit): string {
  const normalized = { ...options };
  if (normalized.attributeFilter) {
    normalized.attributeFilter = [...normalized.attributeFilter].sort();
  }

  return JSON.stringify(normalized, Object.keys(normalized).sort());
}

function isNodeInDOM(target: Node): boolean {
  try {
    if (target.nodeType === Node.DOCUMENT_NODE) {
      return true;
    }
    if (IS_CONNECTED in target) {
      return (target as Element).isConnected;
    }

    // Type assertion để access ownerDocument
    const nodeWithOwner = target as Node & { ownerDocument?: Document };

    return nodeWithOwner.ownerDocument?.contains?.(target) ?? false;
  } catch {
    return false;
  }
}

function isNodeRelevant(mutation: MutationRecord, target: Node): boolean {
  try {
    if (mutation.target === target) {
      return true;
    }
    if (target.contains && typeof target.contains === 'function') {
      return target.contains(mutation.target);
    }

    // Fallback: manual tree traversal
    let node: Node | null = mutation.target;
    while (node && node !== target) {
      node = node.parentNode;
    }

    return node === target;
  } catch (error) {
    debugLog('Error checking node relevance:', error);

    return false;
  }
}

function getOrCreateObserverGroup(
  options: MutationObserverInit
): TObserverGroupProps {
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

function removeSubscriberFromGroups(subscriberId: number): void {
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

export function useMutationObserver(
  target: Node | null,
  options: MutationObserverInit = { childList: true, subtree: true }
): [
  MutationRecord[],
  (cb: TMutationCallbackProps) => () => void,
  () => boolean
] {
  const idRef = useRef<number>(subIdCounter++);
  const [mutations, setMutations] = useState<MutationRecord[]>([]);
  const subscriberRef = useRef<TSubscriberProps | null>(null);
  const isActiveRef = useRef<boolean>(true);

  const serializedOptions = serializeOptions(options);
  const memoizedOptions = useMemo(
    () => JSON.parse(serializedOptions) as MutationObserverInit,
    [serializedOptions]
  );

  const addCallback = useCallback((cb: TMutationCallbackProps) => {
    const subscriber = subscriberRef.current;
    if (subscriber && subscriber.isActive) {
      subscriber.callbacks.add(cb);
    }

    // Return safe cleanup function
    return () => {
      // Use current ref to avoid stale closure
      const currentSubscriber = subscriberRef.current;
      if (currentSubscriber && currentSubscriber.isActive) {
        currentSubscriber.callbacks.delete(cb);
      }
    };
  }, []);

  const refresh = useCallback(() => {
    if (!isActiveRef.current || !target) {
      return false;
    }

    const subscriber = subscriberRef.current;
    if (!subscriber || !subscriber.isActive) {
      return false;
    }

    if (!isNodeInDOM(target)) {
      debugLog('Target not in DOM, cannot refresh');

      return false;
    }

    try {
      const group = getOrCreateObserverGroup(subscriber.options);
      group.observer.observe(target, subscriber.options);

      return true;
    } catch (error) {
      debugLog('Failed to refresh observer:', error);

      return false;
    }
  }, [target]);

  useEffect(() => {
    const cleanupExisting = () => {
      // Mark as inactive immediately
      isActiveRef.current = false;

      // Cleanup subscriber
      if (subscriber) {
        subscriber.isActive = false;
        subscriber.callbacks.clear();
      }

      removeSubscriberFromGroups(subscriber.id);
      subscriberRef.current = null;
    };

    if (!target) {
      return cleanupExisting;
    }

    isActiveRef.current = true;

    // Safe state setter
    const safeSetMutations: React.Dispatch<
      React.SetStateAction<MutationRecord[]>
    > = (value) => {
      if (isActiveRef.current) {
        try {
          setMutations(value);
        } catch (error) {
          debugLog('Failed to set mutations:', error);
        }
      }
    };

    // Create subscriber
    const subscriber: TSubscriberProps = {
      id: idRef.current,
      target,
      options: memoizedOptions,
      setMutations: safeSetMutations,
      callbacks: new Set(),
      isActive: true,
    };

    subscriberRef.current = subscriber;

    // Add to observer group
    const group = getOrCreateObserverGroup(memoizedOptions);
    group.subscribers.set(subscriber.id, subscriber);

    // Start observing if target is in DOM
    if (isNodeInDOM(target)) {
      try {
        group.observer.observe(target, memoizedOptions);
      } catch (error) {
        debugLog('Failed to observe target:', error);
      }
    } else {
      debugLog('Target not in DOM at observation time');
    }

    return cleanupExisting;
  }, [target, memoizedOptions]);

  // Safety cleanup on unmount
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
    };
  }, []);

  return [mutations, addCallback, refresh];
}

// Utility hooks với stable options
export function useDOMContentObserver(target: Node | null) {
  const options = useMemo(
    () => ({
      childList: true,
      subtree: true,
      characterData: true,
    }),
    []
  );

  return useMutationObserver(target, options);
}

export function useAttributeObserver(
  target: Node | null,
  attributeNames?: string[]
) {
  const options = useMemo(
    () => ({
      attributes: true,
      attributeOldValue: true,
      ...(attributeNames && { attributeFilter: [...attributeNames].sort() }),
    }),
    [attributeNames?.sort().join(',')]
  );

  return useMutationObserver(target, options);
}

export function useChildListObserver(
  target: Node | null,
  subtree: boolean = true
) {
  const options = useMemo(
    () => ({
      childList: true,
      subtree,
    }),
    [subtree]
  );

  return useMutationObserver(target, options);
}

// Debug utilities
export function getMutationObserverStats() {
  const stats = {
    groupCount: observerGroups.size,
    totalSubscribers: 0,
    activeSubscribers: 0,
    groups: [] as Array<{
      optionsKey: string;
      subscriberCount: number;
      activeCount: number;
      options: MutationObserverInit;
    }>,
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

// Clear all observers (for testing purposes)
export function cleanupAllObservers(): void {
  observerGroups.forEach((group) => {
    group.subscribers.forEach((subscriber) => {
      subscriber.isActive = false;
    });
    group.observer.disconnect();
  });
  observerGroups.clear();
}

// Force refresh all active observers
export function refreshAllObservers(): number {
  let refreshed = 0;

  observerGroups.forEach((group) => {
    group.subscribers.forEach((subscriber) => {
      if (subscriber.isActive && isNodeInDOM(subscriber.target)) {
        try {
          group.observer.observe(subscriber.target, subscriber.options);
          refreshed++;
        } catch (error) {
          debugLog('Failed to refresh observer:', error);
        }
      }
    });
  });

  return refreshed;
}
