import assert from 'node:assert/strict';
import test from 'node:test';
import { questionPairs } from '../src/content';
import { parseQuestionSetJson } from '../src/content/importQuestionSet';
import {
  AVATAR_VARIANT_COUNT,
  appendRecentQuestion,
  assignAvatars,
  beginAnswer,
  createRound,
  getMaxImpostors,
  getQuestionForPlayer,
  submitAnswer,
  validatePlayers,
} from '../src/game/engine';
import type { Player, Settings } from '../src/types';

const players: Player[] = [
  { id: 'p1', name: 'Luca' },
  { id: 'p2', name: 'Emma' },
  { id: 'p3', name: 'David' },
  { id: 'p4', name: 'Sophie' },
  { id: 'p5', name: 'Noah' },
];

const settings: Settings = {
  impostorCount: 2,
  enabledCategoryIds: ['everyday'],
  hapticsEnabled: true,
  language: 'en',
  repeatMemorySize: 30,
};

function seededRandom(seed = 42): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x1_0000_0000;
  };
}

test('player validation catches the important setup errors', () => {
  assert.equal(validatePlayers(players), null);
  assert.equal(validatePlayers(players.slice(0, 2)), 'tooFewPlayers');
  assert.equal(
    validatePlayers([...players.slice(0, 2), { id: 'p3', name: 'luca' }]),
    'duplicatePlayerNames',
  );
  assert.equal(
    validatePlayers([...players.slice(0, 2), { id: 'p3', name: '  ' }]),
    'emptyPlayerName',
  );
});

test('impostors never equal or outnumber the rest of the group', () => {
  assert.equal(getMaxImpostors(3), 1);
  assert.equal(getMaxImpostors(6), 2);
  assert.equal(getMaxImpostors(20), 9);
});

test('a round assigns unique impostors and compatible private questions', () => {
  const round = createRound({
    players,
    settings,
    recentlyUsedQuestionIds: [],
    questionPairs,
    random: seededRandom(),
  });

  assert.equal(round.impostorIds.length, 2);
  assert.equal(new Set(round.impostorIds).size, 2);
  assert.deepEqual(new Set(round.playerOrder), new Set(players.map((player) => player.id)));
  assert.notEqual(round.majorityQuestion, round.alternateQuestion);

  for (const player of players) {
    assert.equal(
      getQuestionForPlayer(round, player.id),
      round.impostorIds.includes(player.id)
        ? round.alternateQuestion
        : round.majorityQuestion,
    );
  }
});

test('every player receives a distinct avatar while enough variants exist', () => {
  const round = createRound({
    players,
    settings,
    recentlyUsedQuestionIds: [],
    questionPairs,
    random: seededRandom(3),
  });

  const indexes = players.map((player) => round.avatarIndexByPlayerId[player.id]);
  assert.equal(indexes.length, players.length);
  assert.equal(new Set(indexes).size, players.length);
  for (const index of indexes) {
    assert.ok(Number.isInteger(index));
    assert.ok(index >= 0 && index < AVATAR_VARIANT_COUNT);
  }
});

test('a provided avatar assignment carries into the round unchanged', () => {
  const provided = { p1: 3, p2: 0, p3: 6, p4: 1, p5: 5 };
  const round = createRound({
    players,
    settings,
    recentlyUsedQuestionIds: [],
    questionPairs,
    avatarIndexByPlayerId: provided,
    random: seededRandom(9),
  });
  assert.deepEqual(round.avatarIndexByPlayerId, provided);
});

test('assignAvatars keeps existing picks and fills gaps from unused variants', () => {
  const existing = { p1: 2, p2: 7 };
  const assignment = assignAvatars(
    ['p1', 'p2', 'p3', 'p4'],
    existing,
    seededRandom(11),
  );
  assert.equal(assignment.p1, 2);
  assert.equal(assignment.p2, 7);
  const all = Object.values(assignment);
  assert.equal(new Set(all).size, 4);
  for (const index of all) {
    assert.ok(index >= 0 && index < AVATAR_VARIANT_COUNT);
  }
});

test('avatars cycle when the group is larger than the variant pool', () => {
  const ids = Array.from({ length: AVATAR_VARIANT_COUNT + 5 }, (_, index) => `big-${index}`);
  const assignment = assignAvatars(ids, {}, seededRandom(5));

  for (const id of ids) {
    const index = assignment[id];
    assert.ok(Number.isInteger(index));
    assert.ok(index >= 0 && index < AVATAR_VARIANT_COUNT);
  }
});

test('a German round draws its questions from the pair translations', () => {
  const round = createRound({
    players,
    settings: { ...settings, language: 'de' },
    recentlyUsedQuestionIds: [],
    questionPairs,
    random: seededRandom(21),
  });

  const pair = questionPairs.find((candidate) => candidate.id === round.questionPairId);
  assert.ok(pair?.translations?.de);
  const germanQuestions = new Set(pair!.translations!.de!.questions);
  assert.ok(germanQuestions.has(round.majorityQuestion));
  assert.ok(germanQuestions.has(round.alternateQuestion));
  assert.equal(round.placeholder, pair!.translations!.de!.placeholder ?? '');
});

test('answers remain private until the final player submits', () => {
  let round = createRound({
    players: players.slice(0, 3),
    settings: { ...settings, impostorCount: 1 },
    recentlyUsedQuestionIds: [],
    questionPairs,
    random: seededRandom(7),
  });

  for (let index = 0; index < round.playerOrder.length; index += 1) {
    const playerId = round.playerOrder[index];
    assert.equal(round.phase, 'handoff');
    round = beginAnswer(round);
    assert.equal(round.phase, 'answering');
    round = submitAnswer(round, playerId, `Answer ${index + 1}`);
  }

  assert.equal(round.phase, 'answersReveal');
  assert.equal(Object.keys(round.answers).length, 3);
});

test('recently used pairs are avoided while a fresh pair exists', () => {
  const everydayPairs = questionPairs.filter((pair) => pair.categoryId === 'everyday');
  const used = everydayPairs.slice(0, -1).map((pair) => pair.id);
  const onlyFreshPair = everydayPairs.at(-1);
  assert.ok(onlyFreshPair);

  const round = createRound({
    players,
    settings,
    recentlyUsedQuestionIds: used,
    questionPairs,
    random: seededRandom(10),
  });
  assert.equal(round.questionPairId, onlyFreshPair!.id);
});

test('recent history remains unique and capped', () => {
  let history: string[] = [];
  for (let index = 0; index < 40; index += 1) {
    history = appendRecentQuestion(history, `question-${index}`, 30);
  }
  history = appendRecentQuestion(history, 'question-39', 30);
  assert.equal(history.length, 30);
  assert.equal(new Set(history).size, 30);
  assert.equal(history.at(-1), 'question-39');
});

test('imports can extend a built-in category and create a new category', () => {
  const imported = parseQuestionSetJson(
    JSON.stringify({
      categories: [
        {
          id: 'movie-night',
          name: 'Movie Night',
          description: 'Cinema questions',
          emoji: '🎬',
        },
      ],
      questions: [
        {
          id: 'extra-everyday',
          categoryId: 'everyday',
          questions: ['How many alarms do you set?', 'How many messages are unread?'],
          answerType: 'number',
        },
        {
          id: 'movie-night-1',
          categoryId: 'movie-night',
          questions: ['Which film needs a sequel?', 'Which film has too many sequels?'],
          answerType: 'shortText',
        },
      ],
    }),
    [
      {
        id: 'everyday',
        name: 'Everyday',
        description: 'Built in',
        emoji: '☀️',
        defaultEnabled: true,
        ageRating: 0,
      },
    ],
    [],
  );

  assert.equal(imported.questionsToAdd.length, 2);
  assert.equal(imported.categoriesToAdd.length, 1);
  assert.equal(imported.categoriesToAdd[0].id, 'movie-night');
  assert.deepEqual(new Set(imported.affectedCategoryIds), new Set(['everyday', 'movie-night']));
});

test('imports generate collision-safe ids and skip duplicate pairs', () => {
  const existingPair = questionPairs[0];
  const imported = parseQuestionSetJson(
    JSON.stringify({
      questions: [
        {
          id: existingPair.id,
          categoryId: 'everyday',
          questions: ['A completely new first prompt?', 'A completely new second prompt?'],
        },
        {
          id: 'duplicate-copy',
          categoryId: 'everyday',
          questions: existingPair.questions,
        },
      ],
    }),
    [
      {
        id: 'everyday',
        name: 'Everyday',
        description: 'Built in',
        emoji: '☀️',
        defaultEnabled: true,
        ageRating: 0,
      },
    ],
    [existingPair],
  );

  assert.equal(imported.questionsToAdd.length, 1);
  assert.notEqual(imported.questionsToAdd[0].id, existingPair.id);
  assert.equal(imported.skippedDuplicates, 1);
});

test('imports reject malformed files with useful errors', () => {
  assert.throws(() => parseQuestionSetJson('{nope', [], []), /valid JSON/i);
  assert.throws(
    () => parseQuestionSetJson(JSON.stringify({ questions: [] }), [], []),
    /does not contain any questions/i,
  );
});
