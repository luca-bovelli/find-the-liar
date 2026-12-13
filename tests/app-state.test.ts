import assert from 'node:assert/strict';
import test from 'node:test';
import { REPEAT_MEMORY_DEFAULT, REPEAT_MEMORY_MAX, sanitizeState } from '../src/appState';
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

test('appendRecentQuestion honors a zero limit', () => {
  assert.deepEqual(appendRecentQuestion(['a', 'b'], 'c', 0), []);
  assert.deepEqual(appendRecentQuestion(['a', 'b'], 'c', 2), ['b', 'c']);
});
