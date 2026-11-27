import { useCallback, useEffect, useRef, useState } from 'react';

type TSizeProps = { width: number; height: number };
let globalSize: TSizeProps = {
  width: typeof window !== 'undefined' ? window.innerWidth : 0,
  height: typeof window !== 'undefined' ? window.innerHeight : 0,
};

// List subscribers: including setState and custom callback
// Each subscriber will have a setSize and a list of callbacks
type TSubscriberProps = {
  id: number;
  setSize: React.Dispatch<React.SetStateAction<TSizeProps>>;
  callbacks: ((size: TSizeProps) => void)[];
};
let subscribers: TSubscriberProps[] = [];
let handleResize: (() => void) | null = null;
let subIdCounter = 0;

function useWindowResize(): [
  TSizeProps,
  (fn: (size: TSizeProps) => void) => () => void
] {
  // Unique ID for the subscriber
  const idRef = useRef<number>(subIdCounter++);

  const [size, setSize] = useState(globalSize);

  // API for component to register custom callback
  const addCallback = useCallback((fn: (sizeProps: TSizeProps) => void) => {
    const sub = subscribers.find((s) => s.id === idRef.current);
    if (sub && !sub.callbacks.includes(fn)) {
      sub.callbacks.push(fn);
    }

    // Cleanup function to remove the callback
    return () => {
      if (sub) {
        sub.callbacks = sub.callbacks.filter((cb) => cb !== fn);
      }
    };
  }, []);

  useEffect(() => {
    // Register subscriber
    const sub: TSubscriberProps = { id: idRef.current, setSize, callbacks: [] };
    subscribers.push(sub);

    // Assign event listener only one time
    if (!handleResize) {
      handleResize = () => {
        globalSize = {
          width: window.innerWidth,
          height: window.innerHeight,
        };

        // Notify all subscribers
        subscribers.forEach(({ setSize: setSizeProps, callbacks }) => {
          // Update default state
          setSizeProps(globalSize);

          // Call all custom callbacks
          callbacks.forEach((cb) => cb(globalSize));
        });
      };

      window.addEventListener('resize', handleResize);
    }

    // Apply immediately when mounted
    handleResize?.();

    return () => {
      // Unregister subscriber when unmount
      subscribers = subscribers.filter((s) => s.id !== idRef.current);

      // If no one is subscribed anymore -> remove event listener
      if (subscribers.length === 0 && handleResize) {
        window.removeEventListener('resize', handleResize);
        handleResize = null;
      }
    };
  }, []);

  return [size, addCallback];
}

export default useWindowResize;
