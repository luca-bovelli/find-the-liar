# Find the Liar

An offline pass-the-phone party game built with Expo and React Native.

**Play it in the browser: <https://luca-bovelli.github.io/find-the-liar/>**

The web version installs as an app (Share → Add to Home Screen on iOS, Install
on Android and in Chrome or Edge) and then plays fully offline.
`npm run build:web` exports it and `scripts/build-pwa.mts` adds the icons,
manifest and service worker.

Most players receive one question. The configured impostors receive a different,
answer-compatible question without being told that they are impostors. Everyone
answers privately, then the app reveals the majority question and all answers.
The group discusses and votes out loud before manually revealing the liar or liars.

## Run the app

Requirements:

- Node.js 22.13 or newer
- The Expo Go app on an iPhone or Android phone, or a native simulator

```bash
npm install
npm start
```

Scan the QR code with Expo Go. You can also use:

```bash
npm run ios
npm run android
```

## Quality checks

```bash
npm run check
```

This validates all question packs, runs the TypeScript compiler, and executes the
game-engine tests.

## Edit question packs

Question content lives in `src/content/questions`. Each category has one ordinary
JSON file, so no app code needs to change when adding content.

```json
{
  "id": "everyday_009",
  "categoryId": "everyday",
  "questions": [
    "How many alarms do you set in the morning?",
    "How many unread messages are on your phone?"
  ],
  "answerType": "number",
  "placeholder": "Enter a number",
  "tags": ["number", "routine"]
}
```

Rules for good pairs:

- Both prompts must expect the same kind of answer.
- Their likely answers should occupy similar ranges.
- Some overlap should be natural, but the questions should still be meaningfully different.
- Give every pair and category a unique ID.

After editing content, run `npm run validate-content`.

Categories and their default enabled state are defined in
`src/content/categories.json`. When adding a new category file, import it in
`src/content/index.ts`.

## Import question sets in the app

Open **Settings → Import questions**. From there you can copy a ready-made AI
prompt (paste it into any LLM to generate a valid question set) or pick a
`.json` file directly. Imported questions are stored locally and remain
available after closing the app. Custom categories show a share icon in
Settings that exports them as re-importable JSON.

- A question using an existing `categoryId` is appended to that category.
- A category listed in the file is created if its ID does not exist yet.
- If a question references an unknown category without defining it, the app
  automatically creates a basic category from the ID.
- Newly affected categories are enabled automatically.
- Duplicate question pairs are skipped and colliding question IDs are renamed.

See `example-question-set.json` for a ready-to-import template. The root can be
an object containing `categories` and `questions`, or simply an array of question
objects. Each question needs `categoryId` unless the file defines exactly one
category.

Supported `answerType` values are `shortText`, `number`, `rating`, and `name`.
If omitted, the app uses `shortText`.

## Build an installable Android APK

The included `eas.json` has a `preview` profile that generates an APK instead of
the Play Store's non-installable AAB format.

1. Create a free Expo account at https://expo.dev.
2. In this project, run `npx eas-cli@latest login`.
3. Run `npx eas-cli@latest build:configure` once if prompted.
4. Run:

```bash
npm run build:android:apk
```

For the first Android build, let EAS generate and store a new signing keystore.
When the build finishes, download the `.apk` from the provided build page and
send that file or its download link to your friend. They may need to allow their
browser or file manager to install unknown apps.

The `production` EAS profile intentionally produces an AAB for Google Play. Use
the `preview` profile for direct installation.

## Persistence and privacy

Player names, settings, enabled categories, and recent-question history are saved
locally with AsyncStorage. Active answers and secret roles are deliberately not
persisted. During private phases, leaving the app places a neutral privacy cover
over the game before it appears in the app switcher.
