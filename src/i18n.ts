import type { AnswerType, Category, Language, QuestionPair } from './types';

// All user-visible copy lives here. English is the base language and the
// fallback for anything a translation doesn't cover.
export type UIStrings = {
  // Home
  addPlayer: string;
  start: string;
  playerPlaceholder: (index: number) => string;
  // Engine error codes → readable messages (see engine.ts)
  engineErrors: Record<string, string>;
  cantStartTitle: string;
  cantStartFallback: string;
  // Play
  tapToFlip: string;
  answerPlaceholders: Record<AnswerType, string>;
  // Answers reveal / result
  revealOne: string;
  revealMany: string;
  holdToCheckHint: string;
  liarBadge: string;
  notLiarBadge: string;
  theLiar: string;
  theLiars: string;
  everyone: string;
  // the same, as labels over the questions on the result page
  everyoneLabel: string;
  liarLabel: string;
  liarsLabel: string;
  playAgain: string;
  exit: string;
  // Round dialogs
  leaveRoundTitle: string;
  leaveRoundMessage: string;
  leaveRound: string;
  keepPlaying: string;
  roundInProgress: string;
  // Settings
  settingsTitle: string;
  impostors: string;
  impostorHint: (max: number, players: number) => string;
  questionPacks: string;
  importQuestions: string;
  importing: string;
  importDialogTitle: string;
  importDialogMessage: string;
  copyPrompt: string;
  copied: string;
  chooseFile: string;
  cancel: string;
  allowRepeats: string;
  done: string;
  restoreBuiltIns: string;
  haptics: string;
  language: string;
  memoryTitle: string;
  memoryHint: (count: number) => string;
  // Pack editing
  addQuestionSet: string;
  // a pack's menu (held, or right-clicked)
  packOn: string;
  packOff: string;
  shareAction: string;
  editAction: string;
  addQuestion: string;
  packNamePlaceholder: string;
  deletePackTitle: string;
  deletePackMessage: (name: string) => string;
  deleteQuestionTitle: string;
  deleteAction: string;
  questionTypeLabels: Record<AnswerType, string>;
  majorityQuestionLabel: string;
  impostorQuestionLabel: string;
  placeholderLabel: string;
  save: string;
  pasteJsonPlaceholder: string;
  importAction: string;
  // Import feedback
  importedTitle: string;
  importedPairs: (count: number) => string;
  importedCategories: (count: number) => string;
  importedSkipped: (count: number) => string;
  importFailedTitle: string;
  importFailedFallback: string;
  importTooLarge: string;
  removeImportedTitle: string;
  removeImportedMessage: string;
  removeAll: string;
  ok: string;
  players: string;
  gameSection: string;
  appSection: string;
  questionCount: (count: number) => string;
  moreActions: string;
  back: string;
  removePlayer: (name: string) => string;
  repeatsAllowed: string;
  builtInsRestored: string;
};

const en: UIStrings = {
  addPlayer: 'Add player',
  start: 'Start',
  playerPlaceholder: (index) => `Player ${index}`,
  engineErrors: {
    tooFewPlayers: 'Add at least 3 players.',
    tooManyPlayers: 'A round supports up to 20 players.',
    emptyPlayerName: 'Every player needs a name.',
    duplicatePlayerNames: 'Player names must be unique.',
    noEligibleQuestions: 'Enable at least one category with questions.',
  },
  cantStartTitle: 'Can’t start this round',
  cantStartFallback: 'Check the players and settings.',
  tapToFlip: 'tap to flip',
  answerPlaceholders: {
    shortText: 'Enter your answer',
    number: 'Enter a number',
    rating: 'Rate from 1 to 10',
    name: 'Enter a name',
  },
  revealOne: 'Reveal the liar',
  revealMany: 'Reveal the liars',
  holdToCheckHint: 'hold a player to check them',
  liarBadge: 'LIAR',
  notLiarBadge: 'NOT THE LIAR',
  theLiar: 'THE LIAR',
  theLiars: 'THE LIARS',
  everyone: 'EVERYONE',
  everyoneLabel: 'Everyone',
  liarLabel: 'The liar',
  liarsLabel: 'The liars',
  playAgain: 'Play again',
  exit: 'Exit',
  leaveRoundTitle: 'Leave this round?',
  leaveRoundMessage: 'The answers collected so far will be lost.',
  leaveRound: 'Leave round',
  keepPlaying: 'Keep playing',
  roundInProgress: 'Round in progress',
  settingsTitle: 'Settings',
  impostors: 'Impostors',
  impostorHint: (max, players) => `up to ${max} with ${players} players`,
  questionPacks: 'Question packs',
  importQuestions: 'Import questions',
  importing: 'Importing…',
  importDialogTitle: 'Import questions',
  importDialogMessage:
    'Paste the prompt into any AI chat to generate a question set, then pick the saved JSON file here.',
  copyPrompt: 'Copy AI prompt',
  copied: 'Copied ✓',
  chooseFile: 'Choose file',
  cancel: 'Cancel',
  allowRepeats: 'Allow repeat questions',
  done: 'Done ✓',
  restoreBuiltIns: 'Restore built-in packs',
  haptics: 'Haptics',
  language: 'Language',
  memoryTitle: 'Question memory',
  memoryHint: (count) =>
    count === 0
      ? 'questions can always repeat'
      : `a question can repeat after ${count} others`,
  addQuestionSet: 'New pack',
  packOn: 'Play with this pack',
  packOff: 'Leave this pack out',
  shareAction: 'Share',
  editAction: 'Edit',
  addQuestion: 'Add question',
  packNamePlaceholder: 'Pack name',
  deletePackTitle: 'Delete this pack?',
  deletePackMessage: (name) => `“${name}” and all of its questions are removed.`,
  deleteQuestionTitle: 'Delete this question?',
  deleteAction: 'Delete',
  questionTypeLabels: {
    shortText: 'Text',
    number: 'Number',
    rating: '1–10',
    name: 'Name',
  },
  majorityQuestionLabel: 'Everyone’s question',
  impostorQuestionLabel: 'The liar’s question',
  placeholderLabel: 'Answer hint',
  save: 'Save',
  pasteJsonPlaceholder: 'Paste a question-set JSON here',
  importAction: 'Import',
  importedTitle: 'Imported',
  importedPairs: (count) => `Added ${count} question ${count === 1 ? 'pair' : 'pairs'}.`,
  importedCategories: (count) =>
    `Created ${count} new ${count === 1 ? 'category' : 'categories'}.`,
  importedSkipped: (count) =>
    `Skipped ${count} duplicate ${count === 1 ? 'pair' : 'pairs'}.`,
  importFailedTitle: 'Couldn’t import this file',
  importFailedFallback: 'Choose a valid JSON question set.',
  importTooLarge: 'Question-set files must be smaller than 2 MB.',
  removeImportedTitle: 'Remove imported questions?',
  removeImportedMessage:
    'Every question set imported on this device is deleted. Built-in packs stay.',
  removeAll: 'Remove all',
  ok: 'OK',
  players: 'Players',
  gameSection: 'Game',
  appSection: 'App',
  questionCount: (count) => `${count} ${count === 1 ? 'question' : 'questions'}`,
  moreActions: 'More',
  back: 'Back',
  removePlayer: (name) => `Remove ${name}`,
  repeatsAllowed: 'Questions can repeat again',
  builtInsRestored: 'Built-in packs restored',
};

const de: UIStrings = {
  addPlayer: 'Spieler hinzufügen',
  start: 'Start',
  playerPlaceholder: (index) => `Spieler ${index}`,
  engineErrors: {
    tooFewPlayers: 'Mindestens 3 Spieler hinzufügen.',
    tooManyPlayers: 'Eine Runde unterstützt bis zu 20 Spieler.',
    emptyPlayerName: 'Jeder Spieler braucht einen Namen.',
    duplicatePlayerNames: 'Spielernamen müssen eindeutig sein.',
    noEligibleQuestions: 'Mindestens eine Kategorie mit Fragen aktivieren.',
  },
  cantStartTitle: 'Runde kann nicht starten',
  cantStartFallback: 'Spieler und Einstellungen prüfen.',
  tapToFlip: 'zum Umdrehen tippen',
  answerPlaceholders: {
    shortText: 'Antwort eingeben',
    number: 'Zahl eingeben',
    rating: 'Bewerte von 1 bis 10',
    name: 'Namen eingeben',
  },
  revealOne: 'Lügner aufdecken',
  revealMany: 'Lügner aufdecken',
  holdToCheckHint: 'Spieler halten zum Prüfen',
  liarBadge: 'LÜGNER',
  notLiarBadge: 'KEIN LÜGNER',
  theLiar: 'DER LÜGNER',
  theLiars: 'DIE LÜGNER',
  everyone: 'ALLE',
  everyoneLabel: 'Alle',
  liarLabel: 'Der Lügner',
  liarsLabel: 'Die Lügner',
  playAgain: 'Nochmal spielen',
  exit: 'Schließen',
  leaveRoundTitle: 'Runde verlassen?',
  leaveRoundMessage: 'Die bisherigen Antworten gehen verloren.',
  leaveRound: 'Runde verlassen',
  keepPlaying: 'Weiterspielen',
  roundInProgress: 'Runde läuft',
  settingsTitle: 'Einstellungen',
  impostors: 'Impostor',
  impostorHint: (max, players) => `bis zu ${max} bei ${players} Spielern`,
  questionPacks: 'Fragenpakete',
  importQuestions: 'Fragen importieren',
  importing: 'Importiert…',
  importDialogTitle: 'Fragen importieren',
  importDialogMessage:
    'Füge den Prompt in einen beliebigen KI-Chat ein, um ein Fragenset zu erzeugen, und wähle dann die gespeicherte JSON-Datei aus.',
  copyPrompt: 'KI-Prompt kopieren',
  copied: 'Kopiert ✓',
  chooseFile: 'Datei wählen',
  cancel: 'Abbrechen',
  allowRepeats: 'Fragen wiederholen erlauben',
  done: 'Fertig ✓',
  restoreBuiltIns: 'Eingebaute Pakete wiederherstellen',
  haptics: 'Haptik',
  language: 'Sprache',
  memoryTitle: 'Fragen-Gedächtnis',
  memoryHint: (count) =>
    count === 0
      ? 'Fragen dürfen sich immer wiederholen'
      : `eine Frage kann sich nach ${count} anderen wiederholen`,
  addQuestionSet: 'Neues Paket',
  packOn: 'Mit diesem Paket spielen',
  packOff: 'Dieses Paket weglassen',
  shareAction: 'Teilen',
  editAction: 'Bearbeiten',
  addQuestion: 'Frage hinzufügen',
  packNamePlaceholder: 'Paketname',
  deletePackTitle: 'Dieses Paket löschen?',
  deletePackMessage: (name) => `„${name}“ und alle enthaltenen Fragen werden entfernt.`,
  deleteQuestionTitle: 'Diese Frage löschen?',
  deleteAction: 'Löschen',
  questionTypeLabels: {
    shortText: 'Text',
    number: 'Zahl',
    rating: '1–10',
    name: 'Name',
  },
  majorityQuestionLabel: 'Frage für alle',
  impostorQuestionLabel: 'Frage des Lügners',
  placeholderLabel: 'Antwort-Hinweis',
  save: 'Speichern',
  pasteJsonPlaceholder: 'Fragenset-JSON hier einfügen',
  importAction: 'Importieren',
  importedTitle: 'Importiert',
  importedPairs: (count) =>
    `${count} ${count === 1 ? 'Fragenpaar' : 'Fragenpaare'} hinzugefügt.`,
  importedCategories: (count) =>
    `${count} neue ${count === 1 ? 'Kategorie' : 'Kategorien'} erstellt.`,
  importedSkipped: (count) =>
    `${count} ${count === 1 ? 'Duplikat' : 'Duplikate'} übersprungen.`,
  importFailedTitle: 'Datei konnte nicht importiert werden',
  importFailedFallback: 'Wähle ein gültiges JSON-Fragenset.',
  importTooLarge: 'Fragenset-Dateien müssen kleiner als 2 MB sein.',
  removeImportedTitle: 'Importierte Fragen entfernen?',
  removeImportedMessage:
    'Alle auf diesem Gerät importierten Fragensets werden gelöscht. Eingebaute Pakete bleiben.',
  removeAll: 'Alle entfernen',
  ok: 'OK',
  players: 'Spieler',
  gameSection: 'Spiel',
  appSection: 'App',
  questionCount: (count) => `${count} ${count === 1 ? 'Frage' : 'Fragen'}`,
  moreActions: 'Mehr',
  back: 'Zurück',
  removePlayer: (name) => `${name} entfernen`,
  repeatsAllowed: 'Fragen können sich wieder wiederholen',
  builtInsRestored: 'Eingebaute Pakete wiederhergestellt',
};

export const uiStrings: Record<Language, UIStrings> = { en, de };

export const languageNames: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
};

export function getStrings(language: Language): UIStrings {
  return uiStrings[language] ?? en;
}

export function categoryName(category: Category, language: Language): string {
  return category.translations?.[language]?.name ?? category.name;
}

export function categoryDescription(category: Category, language: Language): string {
  return category.translations?.[language]?.description ?? category.description;
}

export function pairPlaceholder(
  pair: Pick<QuestionPair, 'placeholder' | 'answerType' | 'translations'>,
  language: Language,
): string {
  return (
    pair.translations?.[language]?.placeholder ??
    (language === 'en' ? pair.placeholder : undefined) ??
    getStrings(language).answerPlaceholders[pair.answerType]
  );
}
