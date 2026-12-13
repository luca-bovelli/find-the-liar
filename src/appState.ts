import { categories as builtInCategories, questionPairs as builtInQuestionPairs } from './content';
import { clampImpostorCount } from './game/engine';
import type { Category, PersistedAppState, Player, QuestionPair } from './types';

export const REPEAT_MEMORY_DEFAULT = 30;
export const REPEAT_MEMORY_MAX = 60;

// Saved states own their content, so built-in packs added in an update would
// never reach a device that already has a save. Each save therefore records
// which built-in categories and pairs it has been offered (`knownBuiltInIds`);
// anything newer is merged in on load, and anything the player deleted stays
// deleted.
const builtInCategoryKey = (id: string) => `category:${id}`;
const builtInPairKey = (id: string) => `pair:${id}`;

const allBuiltInIds = [
  ...builtInCategories.map((category) => builtInCategoryKey(category.id)),
  ...builtInQuestionPairs.map((pair) => builtInPairKey(pair.id)),
];

// Saves from before the tracking existed had been offered exactly these
// categories and every pair in them.
const UNTRACKED_BUILT_IN_CATEGORY_IDS = new Set([
  'everyday',
  'childhood',
  'hypothetical',
  'personal',
  'relationships',
  'after-dark',
]);
const untrackedBuiltInIds = [
  ...[...UNTRACKED_BUILT_IN_CATEGORY_IDS].map(builtInCategoryKey),
  ...builtInQuestionPairs
    .filter((pair) => UNTRACKED_BUILT_IN_CATEGORY_IDS.has(pair.categoryId))
    .map((pair) => builtInPairKey(pair.id)),
];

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
  knownBuiltInIds: allBuiltInIds,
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
  const knownBuiltInIds = new Set<string>(
    isLegacy
      ? allBuiltInIds
      : Array.isArray(candidate.knownBuiltInIds)
        ? candidate.knownBuiltInIds.filter((id): id is string => typeof id === 'string')
        : untrackedBuiltInIds,
  );
  const newBuiltInCategories = builtInCategories.filter(
    (category) => !knownBuiltInIds.has(builtInCategoryKey(category.id)),
  );
  const newBuiltInPairs = builtInQuestionPairs.filter(
    (pair) => !knownBuiltInIds.has(builtInPairKey(pair.id)),
  );

  const rawCategories = isLegacy
    ? [
        ...builtInCategories,
        ...(Array.isArray(candidate.customCategories) ? candidate.customCategories : []),
      ]
    : [...(candidate.categories as unknown[]), ...newBuiltInCategories];
  const rawPairs = isLegacy
    ? [
        ...builtInQuestionPairs,
        ...(Array.isArray(candidate.customQuestionPairs)
          ? candidate.customQuestionPairs
          : []),
      ]
    : [...((candidate.questionPairs as unknown[] | undefined) ?? []), ...newBuiltInPairs];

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

  const savedEnabledCategoryIds = Array.isArray(candidate.settings?.enabledCategoryIds)
    ? candidate.settings.enabledCategoryIds.filter((id) => categoryIds.has(id))
    : defaultState.settings.enabledCategoryIds;
  // New built-in packs arrive switched on or off the way a fresh install has them.
  const enabledCategoryIds = [
    ...savedEnabledCategoryIds,
    ...newBuiltInCategories
      .filter(
        (category) =>
          category.defaultEnabled &&
          categoryIds.has(category.id) &&
          !savedEnabledCategoryIds.includes(category.id),
      )
      .map((category) => category.id),
  ];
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
    knownBuiltInIds: allBuiltInIds,
  };
}
