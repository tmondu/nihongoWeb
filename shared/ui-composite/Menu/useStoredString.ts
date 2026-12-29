import { useSyncExternalStore } from 'react';

const CHANGE_EVENT = 'stored-string-change';

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};

export const writeStoredString = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    return; // storage blocked: keep the default
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

/** A localStorage string that is safe to render on the server. */
export function useStoredString(key: string, serverValue: string): string {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) ?? serverValue;
      } catch {
        return serverValue;
      }
    },
    () => serverValue,
  );
}
