import { useEffect, useMemo } from 'react';
import { useMutationObserver } from '.';
import type { TMutationCallback } from './types';

/**
 * Hook to observe DOM content changes (childList + characterData)
 */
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

/**
 * Hook to observe attribute changes
 */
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

/**
 * Hook to observe child list changes
 */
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

/**
 * Hook to observe character data changes only
 */
export function useCharacterDataObserver(
  target: Node | null,
  subtree: boolean = true
) {
  const options = useMemo(
    () => ({
      characterData: true,
      characterDataOldValue: true,
      subtree,
    }),
    [subtree]
  );

  return useMutationObserver(target, options);
}

/**
 * Lightweight hook that only provides callback functionality (no state)
 * Useful when you don't need the mutations array
 */
export function useMutationCallback(
  target: Node | null,
  callback: TMutationCallback,
  options: MutationObserverInit = { childList: true, subtree: true }
): () => boolean {
  const [, addCallback, refresh] = useMutationObserver(target, options);

  useEffect(() => {
    if (callback) {
      const cleanup = addCallback(callback);

      return cleanup;
    }

    return undefined;
  }, [addCallback, callback]);

  return refresh;
}
