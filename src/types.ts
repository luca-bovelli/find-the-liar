export type AnswerType = 'shortText' | 'number' | 'rating' | 'name';

export type Language = 'en' | 'de';

// Optional localized texts keyed by language ("de"). English lives in the
// base fields and doubles as the fallback for missing translations.
export type CategoryTranslation = {
  name?: string;
  description?: string;
};

export type QuestionPairTranslation = {
  questions: string[];
  placeholder?: string;
};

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
  translations?: Partial<Record<Language, CategoryTranslation>>;
};

export type QuestionPair = {
  id: string;
  categoryId: string;
  questions: string[];
  answerType: AnswerType;
  placeholder?: string;
  minPlayers?: number;
  tags?: string[];
  translations?: Partial<Record<Language, QuestionPairTranslation>>;
};

export type Settings = {
  impostorCount: number;
  enabledCategoryIds: string[];
  hapticsEnabled: boolean;
  language: Language;
  // How many questions must pass before a pair could repeat.
  repeatMemorySize: number;
};

// Since v3 ALL content lives in device storage (built-in packs are migrated
// in on first launch), so every pack is equally editable.
export type PersistedAppState = {
  version: 3;
  players: Player[];
  settings: Settings;
  recentlyUsedQuestionIds: string[];
  categories: Category[];
  questionPairs: QuestionPair[];
  // Built-in categories and pairs this save has been offered ("category:<id>",
  // "pair:<id>"), so packs added in later versions can be merged in on load.
  knownBuiltInIds: string[];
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
  avatarIndexByPlayerId: Record<string, number>;
  currentPlayerIndex: number;
  answers: Record<string, string>;
  phase: RoundPhase;
};
