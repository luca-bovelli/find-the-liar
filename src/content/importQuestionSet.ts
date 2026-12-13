import type {
  AnswerType,
  Category,
  Language,
  QuestionPair,
  QuestionPairTranslation,
} from '../types';

const answerTypes = new Set<AnswerType>(['shortText', 'number', 'rating', 'name']);
const MAX_QUESTIONS_PER_IMPORT = 1_000;

export type ImportQuestionSetResult = {
  categoriesToAdd: Category[];
  questionsToAdd: QuestionPair[];
  affectedCategoryIds: string[];
  skippedDuplicates: number;
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function slugify(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `imported-${Date.now()}`;
}

function titleFromId(id: string): string {
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function pairSignature(questions: string[]): string {
  return questions
    .map((question) => question.trim().replace(/\s+/g, ' ').toLowerCase())
    .sort()
    .join('\u241f');
}

export function uniqueId(preferred: string, used: Set<string>): string {
  const base = slugify(preferred);
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

const knownLanguages: Language[] = ['en', 'de'];

function parseTranslations(
  value: unknown,
  questionCount: number,
): Partial<Record<Language, QuestionPairTranslation>> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const result: Partial<Record<Language, QuestionPairTranslation>> = {};
  for (const language of knownLanguages) {
    const raw = value[language];
    if (!isRecord(raw) || !Array.isArray(raw.questions)) {
      continue;
    }
    const questions = raw.questions
      .filter((question): question is string => typeof question === 'string')
      .map((question) => question.trim())
      .filter(Boolean);
    if (questions.length !== questionCount) {
      continue;
    }
    const placeholder =
      typeof raw.placeholder === 'string' && raw.placeholder.trim()
        ? raw.placeholder.trim()
        : undefined;
    result[language] = { questions, ...(placeholder ? { placeholder } : {}) };
  }
  return Object.keys(result).length ? result : undefined;
}

function parseCategory(value: unknown): Category {
  if (!isRecord(value)) {
    throw new Error('Every category must be a JSON object.');
  }
  const rawName = typeof value.name === 'string' ? value.name.trim() : '';
  const rawId = typeof value.id === 'string' ? value.id.trim() : '';
  if (!rawName && !rawId) {
    throw new Error('Every imported category needs an id or name.');
  }
  const id = slugify(rawId || rawName);
  const ageRating = Number(value.ageRating ?? 0);
  return {
    id,
    name: rawName || titleFromId(id),
    description:
      typeof value.description === 'string' && value.description.trim()
        ? value.description.trim()
        : 'Imported question pack',
    emoji:
      typeof value.emoji === 'string' && value.emoji.trim()
        ? value.emoji.trim().slice(0, 8)
        : '📦',
    defaultEnabled: false,
    ageRating: Number.isFinite(ageRating)
      ? Math.min(21, Math.max(0, Math.round(ageRating)))
      : 0,
  };
}

function readRoot(value: unknown): {
  rawCategories: unknown[];
  rawQuestions: unknown[];
} {
  if (Array.isArray(value)) {
    return { rawCategories: [], rawQuestions: value };
  }
  if (!isRecord(value)) {
    throw new Error('The question set must be a JSON object or question array.');
  }
  if (!Array.isArray(value.questions)) {
    throw new Error('The question set needs a questions array.');
  }
  const rawCategories = Array.isArray(value.categories)
    ? value.categories
    : value.category
      ? [value.category]
      : [];
  return { rawCategories, rawQuestions: value.questions };
}

export function parseQuestionSetJson(
  text: string,
  existingCategories: Category[],
  existingPairs: QuestionPair[],
): ImportQuestionSetResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  const { rawCategories, rawQuestions } = readRoot(parsed);
  if (!rawQuestions.length) {
    throw new Error('The question set does not contain any questions.');
  }
  if (rawQuestions.length > MAX_QUESTIONS_PER_IMPORT) {
    throw new Error(`A single import can contain at most ${MAX_QUESTIONS_PER_IMPORT} pairs.`);
  }

  const existingCategoryIds = new Set(existingCategories.map((category) => category.id));
  const importedCategoryMap = new Map<string, Category>();
  for (const rawCategory of rawCategories) {
    const category = parseCategory(rawCategory);
    if (!existingCategoryIds.has(category.id)) {
      importedCategoryMap.set(category.id, category);
    }
  }

  const singleCategoryId =
    rawCategories.length === 1 ? parseCategory(rawCategories[0]).id : undefined;
  const usedQuestionIds = new Set(existingPairs.map((pair) => pair.id));
  const usedSignatures = new Set(existingPairs.map((pair) => pairSignature(pair.questions)));
  const questionsToAdd: QuestionPair[] = [];
  const affectedCategoryIds = new Set<string>();
  let skippedDuplicates = 0;

  for (let index = 0; index < rawQuestions.length; index += 1) {
    const raw = rawQuestions[index];
    if (!isRecord(raw)) {
      throw new Error(`Question ${index + 1} must be a JSON object.`);
    }

    const questions = Array.isArray(raw.questions)
      ? raw.questions
          .filter((question): question is string => typeof question === 'string')
          .map((question) => question.trim())
          .filter(Boolean)
      : [];
    if (questions.length < 2) {
      throw new Error(`Question ${index + 1} needs at least two non-empty prompts.`);
    }
    if (new Set(questions.map((question) => question.toLowerCase())).size !== questions.length) {
      throw new Error(`Question ${index + 1} contains duplicate prompts.`);
    }

    const signature = pairSignature(questions);
    if (usedSignatures.has(signature)) {
      skippedDuplicates += 1;
      continue;
    }

    const rawCategoryId =
      typeof raw.categoryId === 'string' && raw.categoryId.trim()
        ? raw.categoryId
        : singleCategoryId;
    if (!rawCategoryId) {
      throw new Error(
        `Question ${index + 1} needs a categoryId because the file has multiple or no categories.`,
      );
    }
    const categoryId = slugify(rawCategoryId);
    if (!existingCategoryIds.has(categoryId) && !importedCategoryMap.has(categoryId)) {
      importedCategoryMap.set(categoryId, {
        id: categoryId,
        name: titleFromId(categoryId),
        description: 'Imported question pack',
        emoji: '📦',
        defaultEnabled: false,
        ageRating: 0,
      });
    }

    const requestedType = raw.answerType;
    const answerType: AnswerType =
      typeof requestedType === 'string' && answerTypes.has(requestedType as AnswerType)
        ? (requestedType as AnswerType)
        : 'shortText';
    const minPlayers = Number(raw.minPlayers);
    const preferredId =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id
        : `${categoryId}-imported-${index + 1}`;

    const translations = parseTranslations(raw.translations, questions.length);
    questionsToAdd.push({
      id: uniqueId(preferredId, usedQuestionIds),
      categoryId,
      questions,
      answerType,
      // Without a placeholder the UI falls back to a generic localized hint
      // for the answer type, so none is fabricated here.
      placeholder:
        typeof raw.placeholder === 'string' && raw.placeholder.trim()
          ? raw.placeholder.trim()
          : undefined,
      ...(translations ? { translations } : {}),
      minPlayers:
        Number.isFinite(minPlayers) && minPlayers >= 3 && minPlayers <= 20
          ? Math.round(minPlayers)
          : undefined,
      tags: Array.isArray(raw.tags)
        ? raw.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 20)
        : undefined,
    });
    usedSignatures.add(signature);
    affectedCategoryIds.add(categoryId);
  }

  if (!questionsToAdd.length) {
    throw new Error(
      skippedDuplicates
        ? 'Every question pair in this file has already been imported.'
        : 'The file did not contain any usable question pairs.',
    );
  }

  return {
    categoriesToAdd: [...importedCategoryMap.values()].filter((category) =>
      affectedCategoryIds.has(category.id),
    ),
    questionsToAdd,
    affectedCategoryIds: [...affectedCategoryIds],
    skippedDuplicates,
  };
}
