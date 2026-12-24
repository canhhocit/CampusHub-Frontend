import { useSyncExternalStore } from 'react';

// All relative timestamps share one clock, even across a grid of product cards.
const listeners = new Set<() => void>();
let now = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  if (!listeners.size) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach(notify => notify());
    }, 60_000);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearInterval(timer);
  };
}

const getSnapshot = () => now;

export const useCurrentMinute = () => useSyncExternalStore(subscribe, getSnapshot);
