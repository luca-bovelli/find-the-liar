import AsyncStorage from '@react-native-async-storage/async-storage';
import { categories } from './content';
import { clampImpostorCount } from './game/engine';
import type { Category, PersistedAppState, Player, QuestionPair } from './types';

const STORAGE_KEY = '@find-the-liar/app-state-v1';

export function makeId(prefix = 'player'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function makeDefaultPlayer(index: number): Player {
  return {
    id: makeId(),
    name: `Player ${index + 1}`,
  };
}

export const defaultState: PersistedAppState = {
  version: 2,
  players: Array.from({ length: 4 }, (_, index) => makeDefaultPlayer(index)),
  settings: {
    impostorCount: 1,
    enabledCategoryIds: categories
      .filter((category) => category.defaultEnabled)
      .map((category) => category.id),
    hapticsEnabled: true,
  },
  recentlyUsedQuestionIds: [],
  customCategories: [],
  customQuestionPairs: [],
};

function isCustomCategory(value: unknown): value is Category {
  if (!value || typeof value !== 'object') return false;
  const category = value as Partial<Category>;
  return (
    typeof category.id === 'string' &&
    typeof category.name === 'string' &&
    typeof category.description === 'string' &&
    typeof category.emoji === 'string' &&
    typeof category.ageRating === 'number'
  );
}

function isCustomQuestionPair(value: unknown): value is QuestionPair {
  if (!value || typeof value !== 'object') return false;
  const pair = value as Partial<QuestionPair>;
  return (
    typeof pair.id === 'string' &&
    typeof pair.categoryId === 'string' &&
    Array.isArray(pair.questions) &&
    pair.questions.length >= 2 &&
    pair.questions.every((question) => typeof question === 'string') &&
    ['shortText', 'number', 'rating', 'name'].includes(pair.answerType ?? '')
  );
}

export function sanitizeState(value: unknown): PersistedAppState {
  if (!value || typeof value !== 'object') {
    return defaultState;
  }

  const candidate = value as Partial<PersistedAppState>;
  const players = Array.isArray(candidate.players)
    ? candidate.players
        .filter(
          (player): player is Player =>
            Boolean(
              player &&
                typeof player === 'object' &&
                typeof player.id === 'string' &&
                typeof player.name === 'string',
            ),
        )
        .slice(0, 20)
    : defaultState.players;
  const safePlayers = players.length ? players : defaultState.players;
  const customCategories = Array.isArray(candidate.customCategories)
    ? candidate.customCategories.filter(isCustomCategory).slice(0, 200)
    : [];
  const customCategoryIds = new Set(customCategories.map((category) => category.id));
  const builtInCategoryIds = new Set(categories.map((category) => category.id));
  const customQuestionPairs = Array.isArray(candidate.customQuestionPairs)
    ? candidate.customQuestionPairs
        .filter(isCustomQuestionPair)
        .filter(
          (pair) =>
            builtInCategoryIds.has(pair.categoryId) || customCategoryIds.has(pair.categoryId),
        )
        .slice(0, 5_000)
    : [];
  const validCategoryIds = new Set([
    ...categories.map((category) => category.id),
    ...customCategoryIds,
  ]);
  const enabledCategoryIds = Array.isArray(candidate.settings?.enabledCategoryIds)
    ? candidate.settings.enabledCategoryIds.filter((id) => validCategoryIds.has(id))
    : defaultState.settings.enabledCategoryIds;

  return {
    version: 2,
    players: safePlayers,
    settings: {
      impostorCount: clampImpostorCount(
        Number(candidate.settings?.impostorCount ?? 1),
        safePlayers.length,
      ),
      enabledCategoryIds: enabledCategoryIds.length
        ? enabledCategoryIds
        : defaultState.settings.enabledCategoryIds,
      hapticsEnabled:
        typeof candidate.settings?.hapticsEnabled === 'boolean'
          ? candidate.settings.hapticsEnabled
          : true,
    },
    recentlyUsedQuestionIds: Array.isArray(candidate.recentlyUsedQuestionIds)
      ? candidate.recentlyUsedQuestionIds
          .filter((id): id is string => typeof id === 'string')
          .slice(-30)
      : [],
    customCategories,
    customQuestionPairs,
  };
}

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
