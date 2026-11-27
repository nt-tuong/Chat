import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TMutationCallback, ISubscriberProps } from './types';
import { serializeOptions, isNodeInDOM, createSafeStateSetter } from './utils';
import {
  getOrCreateObserverGroup,
  addSubscriberToGroup,
  removeSubscriberFromGroups,
} from './observerManager';
import { debugLog } from '@/utils';

let subIdCounter = 0;

/**
 * Hook to observe DOM mutations on a target node
 *
 * @param target - DOM node to observe
 * @param options - MutationObserver configuration
 * @returns [mutations, addCallback, refresh]
 */
export function useMutationObserver(
  target: Node | null,
  options: MutationObserverInit = { childList: true, subtree: true }
): [MutationRecord[], (cb: TMutationCallback) => () => void, () => boolean] {
  // ref to store unique subscriber ID
  const idRef = useRef<number>(subIdCounter++);
  const [mutations, setMutations] = useState<MutationRecord[]>([]);
  const subscriberRef = useRef<ISubscriberProps | null>(null);
  const isActiveRef = useRef<boolean>(true);

  // Memoize options to prevent unnecessary re-renders
  const serializedOptions = serializeOptions(options);
  const memoizedOptions = useMemo(
    () => JSON.parse(serializedOptions) as MutationObserverInit,
    [serializedOptions]
  );

  /**
   * Add callback to current subscriber
   */
  const addCallback = useCallback((cb: TMutationCallback) => {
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

  /**
   * Manually refresh observer for current target
   */
  const refresh = useCallback(() => {
    if (!isActiveRef.current || !target) {
      return false;
    }

    const subscriber = subscriberRef.current;
    if (!subscriber || !subscriber.isActive) {
      return false;
    }

    if (!isNodeInDOM(target)) {
      debugLog('[useMutationObserver] Target not in DOM, cannot refresh');

      return false;
    }

    try {
      const group = getOrCreateObserverGroup(subscriber.options);
      group.observer.observe(target, subscriber.options);

      return true;
    } catch (error) {
      debugLog('[useMutationObserver] Failed to refresh observer:', error);

      return false;
    }
  }, [target]);

  useEffect(() => {
    if (!target) {
      return () => {};
    }

    isActiveRef.current = true;

    // Create safe state setter
    const safeSetMutations = createSafeStateSetter(setMutations, isActiveRef);

    // Create subscriber
    const subscriber: ISubscriberProps = {
      id: idRef.current,
      target,
      options: memoizedOptions,
      setMutations: safeSetMutations,
      callbacks: new Set(),
      isActive: true,
    };

    subscriberRef.current = subscriber;

    // Add to observer group and start observing
    const success = addSubscriberToGroup(subscriber);

    if (!success) {
      debugLog('[useMutationObserver] Failed to observe target initially');
    }

    return () => {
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
  }, [target, memoizedOptions]);

  // Safety cleanup on unmount
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
    };
  }, []);

  return [mutations, addCallback, refresh];
}
