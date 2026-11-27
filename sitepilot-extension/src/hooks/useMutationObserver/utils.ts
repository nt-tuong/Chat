import { IS_CONNECTED } from '@/constants/app';
import { debugLog } from '@/utils';

/**
 * Serialize MutationObserverInit options to stable string key
 */
export function serializeOptions(options: MutationObserverInit): string {
  const normalized = { ...options };
  if (normalized.attributeFilter) {
    normalized.attributeFilter = [...normalized.attributeFilter].sort();
  }

  return JSON.stringify(normalized, Object.keys(normalized).sort());
}

/**
 * Check if a node is connected to DOM
 */
export function isNodeInDOM(target: Node): boolean {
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

/**
 * Check if a mutation is relevant to target node
 */
export function isNodeRelevant(
  mutation: MutationRecord,
  target: Node
): boolean {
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
    debugLog('[useMutationObserver] Error checking node relevance:', error);

    return false;
  }
}

/**
 * Create safe state setter that checks if component is still active
 */
export function createSafeStateSetter<T>(
  setState: React.Dispatch<React.SetStateAction<T>>,
  isActiveRef: React.RefObject<boolean>
): React.Dispatch<React.SetStateAction<T>> {
  return (value) => {
    if (isActiveRef.current) {
      try {
        setState(value);
      } catch (error) {
        debugLog('[useMutationObserver] Failed to set state:', error);
      }
    }
  };
}
