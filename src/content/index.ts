import categoriesJson from './categories.json';
import afterDarkJson from './questions/after-dark.json';
import brainrotJson from './questions/brainrot.json';
import childhoodJson from './questions/childhood.json';
import everydayJson from './questions/everyday.json';
import hypotheticalJson from './questions/hypothetical.json';
import personalJson from './questions/personal.json';
import relationshipsJson from './questions/relationships.json';
import type { AnswerType, Category, QuestionPair } from '../types';

const validAnswerTypes = new Set<AnswerType>([
  'shortText',
  'number',
  'rating',
  'name',
]);

export const categories = categoriesJson as Category[];

export const questionPairs = [
  ...everydayJson,
  ...childhoodJson,
  ...hypotheticalJson,
  ...personalJson,
  ...relationshipsJson,
  ...afterDarkJson,
  ...brainrotJson,
] as QuestionPair[];

export function validateContent(
  categoryList: Category[] = categories,
  pairs: QuestionPair[] = questionPairs,
): void {
  const categoryIds = new Set<string>();
  const questionIds = new Set<string>();
  const normalizedPrompts = new Set<string>();

  for (const category of categoryList) {
    if (!category.id.trim() || !category.name.trim()) {
      throw new Error('Every category needs a non-empty id and name.');
    }
    if (categoryIds.has(category.id)) {
      throw new Error(`Duplicate category id: ${category.id}`);
    }
    categoryIds.add(category.id);
  }

  for (const pair of pairs) {
    if (!pair.id.trim()) {
      throw new Error('Every question pair needs an id.');
    }
    if (questionIds.has(pair.id)) {
      throw new Error(`Duplicate question pair id: ${pair.id}`);
    }
    questionIds.add(pair.id);

    if (!categoryIds.has(pair.categoryId)) {
      throw new Error(
        `Question pair ${pair.id} references unknown category ${pair.categoryId}.`,
      );
    }
    if (!validAnswerTypes.has(pair.answerType)) {
      throw new Error(`Question pair ${pair.id} has an invalid answer type.`);
    }
    if (!Array.isArray(pair.questions) || pair.questions.length < 2) {
      throw new Error(`Question pair ${pair.id} needs at least two prompts.`);
    }

    const promptsInPair = new Set<string>();
    for (const prompt of pair.questions) {
      const normalized = prompt.trim().replace(/\s+/g, ' ').toLowerCase();
      if (!normalized) {
        throw new Error(`Question pair ${pair.id} contains an empty prompt.`);
      }
      if (promptsInPair.has(normalized)) {
        throw new Error(`Question pair ${pair.id} contains duplicate prompts.`);
      }
      if (normalizedPrompts.has(normalized)) {
        throw new Error(`Duplicate prompt found in question content: ${prompt}`);
      }
      promptsInPair.add(normalized);
      normalizedPrompts.add(normalized);
    }

    for (const [language, translation] of Object.entries(pair.translations ?? {})) {
      if (
        !translation ||
        !Array.isArray(translation.questions) ||
        translation.questions.length !== pair.questions.length ||
        translation.questions.some((prompt) => !prompt.trim())
      ) {
        throw new Error(
          `Question pair ${pair.id} has an invalid "${language}" translation.`,
        );
      }
      if (
        new Set(translation.questions.map((prompt) => prompt.trim().toLowerCase())).size !==
        translation.questions.length
      ) {
        throw new Error(
          `Question pair ${pair.id} has duplicate prompts in its "${language}" translation.`,
        );
      }
    }
  }
}

validateContent();
