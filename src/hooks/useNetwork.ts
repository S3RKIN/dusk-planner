import { useMutationState } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const subscribe = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
};

/** Чи є мережа + скільки змін чекають відправки (TanStack Query ставить їх на паузу без мережі). */
export function useNetwork() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const pending = useMutationState({ filters: { status: 'pending' }, select: (m) => m.state.isPaused }).filter(Boolean).length;
  return { online, pending };
}
