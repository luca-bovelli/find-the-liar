import { categories, questionPairs, validateContent } from '../src/content';

validateContent(categories, questionPairs);

const counts = new Map<string, number>();
for (const pair of questionPairs) {
  counts.set(pair.categoryId, (counts.get(pair.categoryId) ?? 0) + 1);
}

console.log(
  `Validated ${questionPairs.length} question pairs across ${categories.length} categories.`,
);
for (const category of categories) {
  console.log(`- ${category.name}: ${counts.get(category.id) ?? 0}`);
}
