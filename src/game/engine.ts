import type { Language, Player, QuestionPair, Round, Settings } from '../types';
import { AVATAR_VARIANT_COUNT } from './avatarCount';

export { AVATAR_VARIANT_COUNT };

export type RandomSource = () => number;

export type CreateRoundInput = {
  players: Player[];
  settings: Settings;
  recentlyUsedQuestionIds: string[];
  questionPairs: QuestionPair[];
  // Carries the avatar assignment shown during setup into the round;
  // missing players are filled from the unused variants.
  avatarIndexByPlayerId?: Record<string, number>;
  random?: RandomSource;
};

export function assignAvatars(
  playerIds: string[],
  existing: Record<string, number> = {},
  random: RandomSource = Math.random,
): Record<string, number> {
  const assignment: Record<string, number> = {};
  for (const playerId of playerIds) {
    if (existing[playerId] !== undefined) {
      assignment[playerId] = existing[playerId];
    }
  }
  const used = new Set(Object.values(assignment));
  const unused = shuffle(
    Array.from({ length: AVATAR_VARIANT_COUNT }, (_, index) => index).filter(
      (index) => !used.has(index),
    ),
    random,
  );
  const overflow = shuffle(
    Array.from({ length: AVATAR_VARIANT_COUNT }, (_, index) => index),
    random,
  );
  let nextUnused = 0;
  let nextOverflow = 0;
  for (const playerId of playerIds) {
    if (assignment[playerId] !== undefined) {
      continue;
    }
    if (nextUnused < unused.length) {
      assignment[playerId] = unused[nextUnused];
      nextUnused += 1;
    } else {
      assignment[playerId] = overflow[nextOverflow % overflow.length];
      nextOverflow += 1;
    }
  }
  return assignment;
}

function randomIndex(length: number, random: RandomSource): number {
  if (length <= 0) {
    throw new Error('Cannot choose an item from an empty list.');
  }
  return Math.min(length - 1, Math.floor(random() * length));
}

export function shuffle<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, random);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function getMaxImpostors(playerCount: number): number {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

export function clampImpostorCount(count: number, playerCount: number): number {
  return Math.min(Math.max(1, Math.round(count)), getMaxImpostors(playerCount));
}

// Error codes rather than sentences, so the UI can localize them
// (see engineErrors in src/i18n.ts).
export type PlayerValidationError =
  | 'tooFewPlayers'
  | 'tooManyPlayers'
  | 'emptyPlayerName'
  | 'duplicatePlayerNames';

export function validatePlayers(players: Player[]): PlayerValidationError | null {
  if (players.length < 3) {
    return 'tooFewPlayers';
  }
  if (players.length > 20) {
    return 'tooManyPlayers';
  }

  const normalizedNames = players.map((player) => player.name.trim().toLowerCase());
  if (normalizedNames.some((name) => !name)) {
    return 'emptyPlayerName';
  }
  if (new Set(normalizedNames).size !== normalizedNames.length) {
    return 'duplicatePlayerNames';
  }
  return null;
}

export function createRound({
  players,
  settings,
  recentlyUsedQuestionIds,
  questionPairs,
  avatarIndexByPlayerId,
  random = Math.random,
}: CreateRoundInput): Round {
  const playerError = validatePlayers(players);
  if (playerError) {
    throw new Error(playerError);
  }

  const impostorCount = clampImpostorCount(settings.impostorCount, players.length);
  const enabledCategories = new Set(settings.enabledCategoryIds);
  const eligible = questionPairs.filter(
    (pair) =>
      enabledCategories.has(pair.categoryId) &&
      (pair.minPlayers === undefined || pair.minPlayers <= players.length),
  );
  if (!eligible.length) {
    throw new Error('noEligibleQuestions');
  }

  const recent = new Set(recentlyUsedQuestionIds);
  const fresh = eligible.filter((pair) => !recent.has(pair.id));
  const selectionPool = fresh.length ? fresh : eligible;
  const categoryIds = [...new Set(selectionPool.map((pair) => pair.categoryId))];
  const categoryId = categoryIds[randomIndex(categoryIds.length, random)];
  const categoryPool = selectionPool.filter((pair) => pair.categoryId === categoryId);
  const pair = categoryPool[randomIndex(categoryPool.length, random)];

  const language: Language = settings.language ?? 'en';
  const localized = language !== 'en' ? pair.translations?.[language] : undefined;
  const questionTexts =
    localized && localized.questions.length >= 2 ? localized.questions : pair.questions;
  const [majorityQuestion, alternateQuestion] = shuffle(questionTexts, random);
  const shuffledPlayerIds = shuffle(
    players.map((player) => player.id),
    random,
  );
  const impostorIds = shuffledPlayerIds.slice(0, impostorCount);
  const playerOrder = shuffle(shuffledPlayerIds, random);

  const roundAvatars = assignAvatars(
    players.map((player) => player.id),
    avatarIndexByPlayerId ?? {},
    random,
  );

  return {
    id: `round-${Date.now()}-${Math.floor(random() * 1_000_000)}`,
    questionPairId: pair.id,
    categoryId: pair.categoryId,
    majorityQuestion,
    alternateQuestion,
    answerType: pair.answerType,
    // Empty when no localized hint exists; the UI falls back to a generic
    // per-answer-type placeholder in the active language.
    placeholder:
      (language === 'en' ? pair.placeholder : localized?.placeholder) ?? '',
    playerOrder,
    impostorIds,
    avatarIndexByPlayerId: roundAvatars,
    currentPlayerIndex: 0,
    answers: {},
    phase: 'handoff',
  };
}

export function getCurrentPlayerId(round: Round): string {
  return round.playerOrder[round.currentPlayerIndex];
}

export function getQuestionForPlayer(round: Round, playerId: string): string {
  return round.impostorIds.includes(playerId)
    ? round.alternateQuestion
    : round.majorityQuestion;
}

export function beginAnswer(round: Round): Round {
  if (round.phase !== 'handoff') {
    return round;
  }
  return { ...round, phase: 'answering' };
}

export function submitAnswer(round: Round, playerId: string, answer: string): Round {
  if (round.phase !== 'answering') {
    throw new Error('The round is not accepting an answer right now.');
  }
  if (getCurrentPlayerId(round) !== playerId) {
    throw new Error('Only the current player can submit an answer.');
  }

  const trimmedAnswer = answer.trim();
  if (!trimmedAnswer) {
    throw new Error('Enter an answer before continuing.');
  }

  const answers = { ...round.answers, [playerId]: trimmedAnswer };
  const isLastPlayer = round.currentPlayerIndex === round.playerOrder.length - 1;

  if (isLastPlayer) {
    return { ...round, answers, phase: 'answersReveal' };
  }

  return {
    ...round,
    answers,
    currentPlayerIndex: round.currentPlayerIndex + 1,
    phase: 'handoff',
  };
}

export function revealImpostors(round: Round): Round {
  if (round.phase !== 'answersReveal') {
    return round;
  }
  return { ...round, phase: 'impostorReveal' };
}

export function appendRecentQuestion(
  recentIds: string[],
  questionPairId: string,
  limit = 30,
): string[] {
  if (limit <= 0) {
    return [];
  }
  return [...recentIds.filter((id) => id !== questionPairId), questionPairId].slice(
    -limit,
  );
}
