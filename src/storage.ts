import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaultState, sanitizeState } from './appState';
import type { PersistedAppState } from './types';

// Pure state logic (defaults, sanitizing, migration) lives in appState.ts
// so node tests can import it without dragging AsyncStorage in.
export {
  REPEAT_MEMORY_DEFAULT,
  REPEAT_MEMORY_MAX,
  defaultState,
  makeDefaultPlayer,
  makeId,
  sanitizeState,
} from './appState';

const STORAGE_KEY = '@find-the-liar/app-state-v1';

export async function loadAppState(): Promise<PersistedAppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : defaultState;
  } catch {
    return defaultState;
  }
}

export async function saveAppState(state: PersistedAppState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
