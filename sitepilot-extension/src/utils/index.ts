import { MAGIC_NUMBERS } from '@/constants/app';

// Debug mode
const DEBUG_MODE =
  typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

/**
 * Creates a debounced function that delays invoking `func` until after `wait` milliseconds have elapsed
 * since the last time the debounced function was called.
 *
 * This is useful for handling events like search input, window resizing, or button clicks
 * where rapid successive calls should be minimized.
 *
 * @param {Function} func - The function to debounce.
 * @param {number} [wait=DEFAULT_TIMEOUT] - The number of milliseconds to delay execution.
 * @returns {Function} A debounced version of the given function.
 *
 * @example
 * window.addEventListener('input', debounce((e) => {
 *   console.log('Input event fired:', e.target.value);
 * }, 300));
 */
export const debounce = (
  func: (...args: any[]) => void,
  wait: number = MAGIC_NUMBERS.DEFAULT_TIMEOUT
) => {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return (...args: any[]) => {
    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
};

/**
 * Creates a throttled function that only invokes the provided function at most once per specified time interval.
 *
 * This is useful for limiting the execution rate of event handlers such as scrolling, resizing, or key presses.
 *
 * @param {Function} func - The function to throttle.
 * @param {number} [wait=DEFAULT_TIMEOUT] - The minimum time (in ms) between function calls.
 * @returns {Function} A throttled version of the given function.
 *
 * @example
 * window.addEventListener('scroll', throttle(() => {
 *   console.log('Scroll event fired!');
 * }, 200));
 */
export const throttle = (
  func: (...args: any[]) => void,
  wait: number = MAGIC_NUMBERS.DEFAULT_TIMEOUT
) => {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let lastCalled = 0;

  return (...args: any[]) => {
    const now = Date.now();
    const remaining = wait - (now - lastCalled);

    if (remaining <= 0) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }

      lastCalled = now;
      func(...args);
    } else if (!timeout) {
      timeout = setTimeout(() => {
        lastCalled = Date.now();
        timeout = null;
        func(...args);
      }, remaining);
    }
  };
};

/**
 * Caches the results of a function to optimize performance.
 *
 * This function prevents redundant recalculations by storing previously computed values
 * and quickly retrieving them when the same inputs are provided.
 *
 * @template T - A function type that takes any arguments and returns a value.
 * @param {T} fn - The function to be memoized.
 * @returns {T} A memoized version of the provided function.
 *
 * @example
 * const add = (a, b) => a + b;
 * const memoizedAdd = memoize(add);
 * console.log(memoizedAdd(2, 3)); // 5 (calculated)
 * console.log(memoizedAdd(2, 3)); // 5 (cached)
 */
export const memoize = <T extends (...args: any[]) => any>(fn: T): T => {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key =
      args.length === 1 && typeof args[0] === 'object'
        ? JSON.stringify(args[0]) // Ensure objects are serialized properly
        : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key) as ReturnType<T>;
    }

    const result = fn(...args);
    cache.set(key, result);

    return result;
  }) as T;
};

/**
 * Creates a deep copy of an object or array.
 *
 * This function recursively copies all nested objects and arrays, ensuring
 * that modifications to the copied object do not affect the original object.
 *
 * @template T - The type of the object to be copied.
 * @param {T} obj - The object to be deeply copied.
 * @returns {T} The deeply copied object.
 *
 * @example
 * const original = { a: 1, b: { c: 2 } };
 * const copy = deepCopy(original);
 * console.log(copy.b.c); // 2
 * copy.b.c = 3;
 * console.log(original.b.c); // 2 (remains unchanged)
 */
export const deepCopy = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => deepCopy(item)) as T;
  }

  return Object.keys(obj).reduce((acc, key) => {
    (acc as any)[key] = deepCopy((obj as any)[key]);

    return acc;
  }, {} as Partial<T>) as T;
};

/**
 * Flattens a nested array into a single-level array.
 *
 * This function recursively flattens arrays of any depth into a single array.
 *
 * @param {any[]} arr - The nested array to be flattened.
 * @returns {any[]} A new array with all nested elements extracted.
 *
 * @example
 * const nestedArray = [1, [2, [3, 4]], 5];
 * const flatArray = flatten(nestedArray);
 * console.log(flatArray); // [1, 2, 3, 4, 5]
 */
export const flatten = (arr: any[]): any[] =>
  arr.reduce(
    (flat, toFlatten) =>
      flat.concat(Array.isArray(toFlatten) ? flatten(toFlatten) : toFlatten),
    []
  );

export function combinePaths(...paths: string[]): string {
  // Join all parts together using the common separator "/"
  const combinedPath = paths.join('/');

  // Use regex to remove extra separators (if any)
  return combinedPath.replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
}

/**
 * Generates a unique identifier (UUID).
 * @returns A UUID string
 */
export function generateUUID() {
  let time = new Date().getTime(); // Timestamp

  // Time in microseconds since page-load or 0 if unsupported
  let d2 =
    (typeof performance !== 'undefined' &&
      performance.now &&
      performance.now() * 1000) ||
    0;

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    let r = Math.random() * 16; //random number between 0 and 16
    if (time > 0) {
      // Use timestamp until depleted
      r = (time + r) % 16 | 0;
      time = Math.floor(time / 16);
    } else {
      // Use microseconds since page-load if supported
      r = (d2 + r) % 16 | 0;
      d2 = Math.floor(d2 / 16);
    }

    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function canAccessIFrame(iframe: HTMLIFrameElement) {
  try {
    return !!(iframe.contentDocument || iframe.contentWindow?.document);
  } catch {
    return false;
  }
}

export function getAllIFrames() {
  const iframes: HTMLIFrameElement[] = [];
  const visited = new WeakSet<HTMLIFrameElement>();

  function collectIFrames(win: Window | null) {
    if (!win) {
      return;
    }
    try {
      win.document.querySelectorAll('iframe').forEach((iframe) => {
        if (visited.has(iframe)) {
          return;
        }
        if (!canAccessIFrame(iframe)) {
          return;
        }

        visited.add(iframe);
        iframes.push(iframe);
        collectIFrames(iframe.contentWindow);
      });
    } catch (err) {
      // Cross-origin or access error
      console.warn('Cannot access iframe:', err);
    }
  }

  collectIFrames(window);

  return iframes;
}

export function debugLog(message: string = '', ...args: any[]) {
  if (DEBUG_MODE) {
    // Case 1: The message and args have value
    if (message && args) {
      console.log(`${message}`, ...args);
    }

    // Case 2: The only args have value
    if (args) {
      console.log(`${message}`, ...args);
    } else {
      // Case 3: The only message have value
      console.log(`${message}`);
    }
  }
}
