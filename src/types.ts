export type AnswerType = 'shortText' | 'number' | 'rating' | 'name';

export type Player = {
  id: string;
  name: string;
};

export type Category = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  defaultEnabled: boolean;
  ageRating: number;
};

export type QuestionPair = {
  id: string;
  categoryId: string;
  questions: string[];
  answerType: AnswerType;
  placeholder?: string;
  minPlayers?: number;
  tags?: string[];
};

export type Settings = {
  impostorCount: number;
  enabledCategoryIds: string[];
  hapticsEnabled: boolean;
};

export type PersistedAppState = {
  version: 2;
  players: Player[];
  settings: Settings;
  recentlyUsedQuestionIds: string[];
  customCategories: Category[];
  customQuestionPairs: QuestionPair[];
};

export type RoundPhase =
  | 'handoff'
  | 'answering'
  | 'answersReveal'
  | 'impostorReveal';

export type Round = {
  id: string;
  questionPairId: string;
  categoryId: string;
  majorityQuestion: string;
  alternateQuestion: string;
  answerType: AnswerType;
  placeholder: string;
  playerOrder: string[];
  impostorIds: string[];
  currentPlayerIndex: number;
  answers: Record<string, string>;
  phase: RoundPhase;
};
