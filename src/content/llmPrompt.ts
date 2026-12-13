// The prompt users paste into an LLM to generate an importable question set.
export const questionSetPrompt = `Create a question set for "Find the Liar", a party game. Each round, most players secretly receive the same question while one or more impostors receive a related but different question. Everyone answers, answers are compared, and the group tries to spot whose answer doesn't fit.

Write question PAIRS. The two questions in a pair must be related closely enough that the impostor's answer looks plausible next to the others, but different enough that sharp players can notice something is off. Both questions must be answerable in a few words.

Output ONLY valid JSON in exactly this shape (no markdown, no commentary):

{
  "categories": [
    {
      "id": "kebab-case-id",
      "name": "Category Name",
      "description": "One short line describing the pack",
      "emoji": "🎬",
      "ageRating": 0
    }
  ],
  "questions": [
    {
      "id": "kebab-case-id-001",
      "categoryId": "kebab-case-id",
      "questions": [
        "Question most players receive?",
        "Question the impostor receives?"
      ],
      "answerType": "shortText",
      "placeholder": "Enter a film",
      "translations": {
        "de": {
          "questions": [
            "German version of the majority question?",
            "German version of the impostor question?"
          ],
          "placeholder": "Film eingeben"
        }
      }
    }
  ]
}

Rules:
- "questions" is written in English. Every pair MUST also include the "translations.de" object with a natural German translation (casual du-form) of both questions and the placeholder, so the pack works in both app languages.
- "answerType" must be one of: "shortText", "number", "rating", "name".
  Use "number" when both questions are answered with a number, "rating" for 1-10 scales, "name" when the answer is a person, otherwise "shortText". Both questions in a pair must use the same answer type.
- "placeholder" is a short descriptive hint shown in the empty answer field, like "Enter a number" or "Enter a film". Never write example answers ("For example: ...").
- "ageRating" is 0 for all-ages content, or a minimum age like 16 or 18.
- Every question pair's "categoryId" must match a category in "categories".
- Answers should be short (1-3 words). Avoid pairs where the two questions produce obviously different kinds of answers (positive vs negative, weekday vs weekend) — the liar should only be caught by paying attention, not instantly.
- Generate 15-25 question pairs unless asked otherwise.

Theme of the question set: [DESCRIBE YOUR THEME HERE]`;
