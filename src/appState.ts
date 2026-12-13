import { categories as builtInCategories, questionPairs as builtInQuestionPairs } from './content';
import { clampImpostorCount } from './game/engine';
import type { Category, PersistedAppState, Player, QuestionPair } from './types';

export const REPEAT_MEMORY_DEFAULT = 30;
export const REPEAT_MEMORY_MAX = 60;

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
  version: 3,
  players: Array.from({ length: 4 }, (_, index) => makeDefaultPlayer(index)),
  settings: {
    impostorCount: 1,
    enabledCategoryIds: builtInCategories
      .filter((category) => category.defaultEnabled)
      .map((category) => category.id),
    hapticsEnabled: true,
    language: 'en',
    repeatMemorySize: REPEAT_MEMORY_DEFAULT,
  },
  recentlyUsedQuestionIds: [],
  categories: builtInCategories,
  questionPairs: builtInQuestionPairs,
};

function isCategory(value: unknown): value is Category {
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

function isQuestionPair(value: unknown): value is QuestionPair {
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

function clampRepeatMemory(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return REPEAT_MEMORY_DEFAULT;
  }
  return Math.min(REPEAT_MEMORY_MAX, Math.max(0, Math.round(parsed)));
}

type LegacyState = Partial<PersistedAppState> & {
  customCategories?: unknown;
  customQuestionPairs?: unknown;
};

export function sanitizeState(value: unknown): PersistedAppState {
  if (!value || typeof value !== 'object') {
    return defaultState;
  }

  const candidate = value as LegacyState;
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

  // v2 kept built-in content in the bundle and only stored custom packs;
  // v3 owns everything. Migrating merges built-ins with whatever customs
  // the device had.
  const isLegacy = !Array.isArray(candidate.categories);
  const rawCategories = isLegacy
    ? [
        ...builtInCategories,
        ...(Array.isArray(candidate.customCategories) ? candidate.customCategories : []),
      ]
    : (candidate.categories as unknown[]);
  const rawPairs = isLegacy
    ? [
        ...builtInQuestionPairs,
        ...(Array.isArray(candidate.customQuestionPairs)
          ? candidate.customQuestionPairs
          : []),
      ]
    : ((candidate.questionPairs as unknown[] | undefined) ?? []);

  const seenCategoryIds = new Set<string>();
  const categories = rawCategories
    .filter((category): category is Category => {
      if (!isCategory(category) || seenCategoryIds.has(category.id)) {
        return false;
      }
      seenCategoryIds.add(category.id);
      return true;
    })
    .slice(0, 200);
  const categoryIds = new Set(categories.map((category) => category.id));

  const seenPairIds = new Set<string>();
  const questionPairs = rawPairs
    .filter((pair): pair is QuestionPair => {
      if (
        !isQuestionPair(pair) ||
        seenPairIds.has(pair.id) ||
        !categoryIds.has(pair.categoryId)
      ) {
        return false;
      }
      seenPairIds.add(pair.id);
      return true;
    })
    .slice(0, 5_000);

  const enabledCategoryIds = Array.isArray(candidate.settings?.enabledCategoryIds)
    ? candidate.settings.enabledCategoryIds.filter((id) => categoryIds.has(id))
    : defaultState.settings.enabledCategoryIds;
  const repeatMemorySize = clampRepeatMemory(
    candidate.settings?.repeatMemorySize ?? REPEAT_MEMORY_DEFAULT,
  );

  return {
    version: 3,
    players: safePlayers,
    settings: {
      impostorCount: clampImpostorCount(
        Number(candidate.settings?.impostorCount ?? 1),
        safePlayers.length,
      ),
      enabledCategoryIds: enabledCategoryIds.length
        ? enabledCategoryIds
        : defaultState.settings.enabledCategoryIds.filter((id) => categoryIds.has(id)),
      hapticsEnabled:
        typeof candidate.settings?.hapticsEnabled === 'boolean'
          ? candidate.settings.hapticsEnabled
          : true,
      language: candidate.settings?.language === 'de' ? 'de' : 'en',
      repeatMemorySize,
    },
    recentlyUsedQuestionIds:
      Array.isArray(candidate.recentlyUsedQuestionIds) && repeatMemorySize > 0
        ? candidate.recentlyUsedQuestionIds
            .filter((id): id is string => typeof id === 'string')
            .slice(-repeatMemorySize)
        : [],
    categories,
    questionPairs,
  };
}
