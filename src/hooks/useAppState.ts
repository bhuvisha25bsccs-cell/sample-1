import { useCallback, useState } from 'react';
import type { AppState, Preferences } from '../data/types';
import { clearState, getStorageNotice, loadState, saveState } from '../utils/storage';

export interface UseAppStateResult {
  state: AppState;
  storageNotice: string | null;
  updateState: (updater: (previous: AppState) => AppState) => void;
  setPreferences: (patch: Partial<Preferences>) => void;
  resetAllData: () => void;
}

export function useAppState(): UseAppStateResult {
  const [state, setState] = useState<AppState>(() => loadState());
  const [storageNotice, setStorageNotice] = useState<string | null>(() => getStorageNotice());

  const updateState = useCallback((updater: (previous: AppState) => AppState) => {
    setState((previous) => {
      const next = updater(previous);
      saveState(next);
      setStorageNotice(getStorageNotice());
      return next;
    });
  }, []);

  const setPreferences = useCallback(
    (patch: Partial<Preferences>) => {
      updateState((previous) => ({
        ...previous,
        preferences: { ...previous.preferences, ...patch },
      }));
    },
    [updateState],
  );

  const resetAllData = useCallback(() => {
    clearState();
    setState(loadState());
    setStorageNotice(getStorageNotice());
  }, []);

  return { state, storageNotice, updateState, setPreferences, resetAllData };
}
