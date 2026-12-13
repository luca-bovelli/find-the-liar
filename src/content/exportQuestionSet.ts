import type { Category, QuestionPair } from '../types';

// Serializes one category and its question pairs into the same JSON shape
// parseQuestionSetJson accepts, so a shared set can be imported directly.
export function serializeQuestionSet(category: Category, pairs: QuestionPair[]): string {
  return JSON.stringify(
    {
      categories: [
        {
          id: category.id,
          name: category.name,
          description: category.description,
          emoji: category.emoji,
          ageRating: category.ageRating,
        },
      ],
      questions: pairs.map((pair) => ({
        id: pair.id,
        categoryId: pair.categoryId,
        questions: pair.questions,
        answerType: pair.answerType,
        ...(pair.placeholder ? { placeholder: pair.placeholder } : {}),
        ...(pair.minPlayers ? { minPlayers: pair.minPlayers } : {}),
        ...(pair.tags?.length ? { tags: pair.tags } : {}),
        ...(pair.translations ? { translations: pair.translations } : {}),
      })),
    },
    null,
    2,
  );
}
