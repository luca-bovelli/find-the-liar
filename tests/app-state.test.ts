import assert from 'node:assert/strict';
import test from 'node:test';
import {
  REPEAT_MEMORY_DEFAULT,
  REPEAT_MEMORY_MAX,
  defaultState,
  sanitizeState,
} from '../src/appState';
import { categories as builtInCategories, questionPairs as builtInQuestionPairs } from '../src/content';
import { appendRecentQuestion } from '../src/game/engine';

const v2Players = [
  { id: 'p1', name: 'Luca' },
  { id: 'p2', name: 'Emma' },
  { id: 'p3', name: 'David' },
];

const customCategory = {
  id: 'movie-night',
  name: 'Movie Night',
  description: 'Cinema questions',
  emoji: '🎬',
  defaultEnabled: false,
  ageRating: 0,
};

const customPair = {
  id: 'movie-night-1',
  categoryId: 'movie-night',
  questions: ['Which film needs a sequel?', 'Which film has too many sequels?'],
  answerType: 'shortText' as const,
};

test('a v2 state migrates built-in content into storage alongside customs', () => {
  const migrated = sanitizeState({
    version: 2,
    players: v2Players,
    settings: {
      impostorCount: 1,
      enabledCategoryIds: ['everyday', 'movie-night'],
      hapticsEnabled: true,
      language: 'de',
    },
    recentlyUsedQuestionIds: ['everyday_001'],
    customCategories: [customCategory],
    customQuestionPairs: [customPair],
  });

  assert.equal(migrated.version, 3);
  assert.equal(
    migrated.categories.length,
    builtInCategories.length + 1,
  );
  assert.ok(migrated.categories.some((category) => category.id === 'movie-night'));
  assert.equal(
    migrated.questionPairs.length,
    builtInQuestionPairs.length + 1,
  );
  assert.ok(migrated.questionPairs.some((pair) => pair.id === 'movie-night-1'));
  assert.deepEqual(migrated.settings.enabledCategoryIds, ['everyday', 'movie-night']);
  assert.equal(migrated.settings.language, 'de');
  assert.equal(migrated.settings.repeatMemorySize, REPEAT_MEMORY_DEFAULT);
});

test('a v3 state passes through and drops orphaned pairs', () => {
  const state = sanitizeState({
    version: 3,
    players: v2Players,
    settings: {
      impostorCount: 1,
      enabledCategoryIds: ['movie-night'],
      hapticsEnabled: true,
      language: 'en',
      repeatMemorySize: 10,
    },
    recentlyUsedQuestionIds: [],
    categories: [customCategory],
    questionPairs: [customPair, { ...customPair, id: 'orphan', categoryId: 'gone' }],
    knownBuiltInIds: defaultState.knownBuiltInIds,
  });

  assert.equal(state.categories.length, 1);
  assert.deepEqual(
    state.questionPairs.map((pair) => pair.id),
    ['movie-night-1'],
  );
  assert.equal(state.settings.repeatMemorySize, 10);
});

test('repeat memory clamps and trims the recent list', () => {
  const recent = Array.from({ length: 40 }, (_, index) => `q-${index}`);
  const state = sanitizeState({
    version: 3,
    players: v2Players,
    settings: { repeatMemorySize: 10 },
    recentlyUsedQuestionIds: recent,
    categories: [customCategory],
    questionPairs: [customPair],
  });
  assert.equal(state.recentlyUsedQuestionIds.length, 10);
  assert.equal(state.recentlyUsedQuestionIds.at(-1), 'q-39');

  const clamped = sanitizeState({
    version: 3,
    players: v2Players,
    settings: { repeatMemorySize: 999 },
    recentlyUsedQuestionIds: [],
    categories: [customCategory],
    questionPairs: [customPair],
  });
  assert.equal(clamped.settings.repeatMemorySize, REPEAT_MEMORY_MAX);

  const zero = sanitizeState({
    version: 3,
    players: v2Players,
    settings: { repeatMemorySize: 0 },
    recentlyUsedQuestionIds: recent,
    categories: [customCategory],
    questionPairs: [customPair],
  });
  assert.equal(zero.settings.repeatMemorySize, 0);
  assert.equal(zero.recentlyUsedQuestionIds.length, 0);
});

// The Brain Rot pack shipped after saves started owning their content.
const addedPackId = 'brainrot';

function savedBefore(packId: string, extra: Record<string, unknown> = {}) {
  return {
    version: 3,
    players: v2Players,
    settings: { enabledCategoryIds: ['everyday'] },
    recentlyUsedQuestionIds: [],
    categories: builtInCategories.filter((category) => category.id !== packId),
    questionPairs: builtInQuestionPairs.filter((pair) => pair.categoryId !== packId),
    ...extra,
  };
}

test('a save from before a new built-in pack picks the pack up on load', () => {
  const addedPairs = builtInQuestionPairs.filter((pair) => pair.categoryId === addedPackId);
  assert.ok(addedPairs.length > 0, 'the added pack ships with pairs');

  const state = sanitizeState(savedBefore(addedPackId));

  assert.ok(state.categories.some((category) => category.id === addedPackId));
  assert.equal(state.questionPairs.length, builtInQuestionPairs.length);
  // It arrives the way a fresh install has it (off), without touching the player's picks.
  assert.deepEqual(state.settings.enabledCategoryIds, ['everyday']);
  assert.deepEqual(state.knownBuiltInIds, defaultState.knownBuiltInIds);
});

test('built-in packs a player deleted stay deleted', () => {
  const afterDeleting = sanitizeState(
    savedBefore(addedPackId, { knownBuiltInIds: defaultState.knownBuiltInIds }),
  );
  assert.ok(!afterDeleting.categories.some((category) => category.id === addedPackId));

  // Saves from before the tracking existed keep their deletions of the original packs too.
  const untracked = sanitizeState(savedBefore('after-dark'));
  assert.ok(!untracked.categories.some((category) => category.id === 'after-dark'));
  assert.ok(!untracked.questionPairs.some((pair) => pair.categoryId === 'after-dark'));
});

test('appendRecentQuestion honors a zero limit', () => {
  assert.deepEqual(appendRecentQuestion(['a', 'b'], 'c', 0), []);
  assert.deepEqual(appendRecentQuestion(['a', 'b'], 'c', 2), ['b', 'c']);
});
