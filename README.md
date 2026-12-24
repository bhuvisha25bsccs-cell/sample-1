# SpellStreak

A cheerful, offline-first spelling practice app for young learners. Children hear a word, type its
spelling, build a daily streak, and revisit tricky words in a personal Word Bank. Teachers or
organisers can also run a friendly local classroom spelling bee on the same device.

## Features

- **Grade-level word data:** 72 original, age-appropriate words across Grades 1–6 and three
  difficulty levels (easy, medium, hard), each with a child-friendly meaning and optional example.
- **Practice:** spoken word prompt (Play Word), clue card, typed answer, progress indicator,
  accessible feedback, and a clearly labelled "Reveal answer / Skip word" action. Spelling is never
  shown before submission. Positive streak milestones celebrate consecutive correct answers.
- **Optional spoken answer input:** Speak Answer uses `SpeechRecognition` /
  `webkitSpeechRecognition` to place heard words into the editable spelling field for review before
  Submit. It never auto-submits and never records or uploads audio; typing always works.
- **Documented answer rule:** surrounding spaces are trimmed and answers are compared
  case-insensitively; internal spelling differences (missing, extra, wrong letters or internal
  spaces) are preserved. Empty submissions are blocked. Up to three attempts per word.
- **Streaks and daily goal:** current and best streak from real practice dates, a 10-word daily
  goal, and optional celebration effects that respect reduced-motion settings.
- **Lightning Round:** optional short rounds (30, 60, or 90 seconds with 5, 8, or 12 words),
  accessible timer announcements, and no penalties when time runs out. Standard Practice remains
  untimed.
- **Personal Word Bank:** missed words are saved once with their meaning, grade, review status,
  review/miss counts and last-missed date; filterable by All / Needs practice / Mastered. Each word
  has Practise, Mark reviewed, and Remove actions, plus a dedicated mistake-review flow.
- **Progress:** sessions completed, words attempted, correct answers, accuracy, current streak,
  recent activity, and a Monday–Sunday weekly summary with text labels (never colour alone).
- **Settings:** optional grade and difficulty, sound toggle, celebration-effects toggle, confirmed
  reset of preferences, and confirmed reset of all local data. No account and no personal
  identifying information.
- **Local Spelling Bee:** configure a title, grade, round length and difficulty; preview the setup;
  play a single-device round with pronunciation, scoring and round summary. No accounts, public
  rooms, online classmates, or real-time networking.

## Technology stack

- React 19 + TypeScript + Vite
- Vitest (unit tests) and ESLint + typescript-eslint (linting)
- Browser `SpeechSynthesis` (pronunciation) and optional `SpeechRecognition` / `webkitSpeechRecognition`
  (spoken answers) APIs; `localStorage` for persistence
- No UI framework, router library, or backend dependencies

## Prerequisites

- Node.js 20 or newer
- npm (bundled with Node.js)
- A modern browser for speech support (see below)

## Installation

```bash
npm install
```

## Development commands

```bash
npm run dev         # start Vite dev server (prints the local URL)
npm run build       # type-check with tsc --noEmit, then build production bundle to dist/
npm run preview     # serve the production build locally
npm run lint        # ESLint
npm test            # run the Vitest suite once
npm run test:watch  # Vitest in watch mode
```

## Production build

`npm run build` writes static files to `dist/` that can be hosted on any static file server or
opened via a local preview (`npm run preview`). The app uses hash navigation, so no server-side
routing configuration is needed.

## Tests

`npm test` runs deterministic unit tests (controlled dates, a fixed clock and a fake speech
recognition constructor) covering: answer normalization and checking, bundled word validation,
grade/difficulty selection and fallbacks, session progression, consecutive-correct milestones,
Lightning Round configuration, streak and weekly calculations, Word Bank updates, spoken-answer
recognition and error handling, contest setup validation, guarded storage parsing, and a full
learner-journey scenario.

## Browser support for speech

Pronunciation uses the browser's `SpeechSynthesis` API and prefers an English (`en-US` / `en-GB`)
voice when available. It is never autoplayed — audio only starts when a learner presses
**Play Word**.

- Supported in recent versions of Chrome, Edge, Safari, and Firefox (voice availability varies by
  operating system and browser).
- If `speechSynthesis` or `SpeechSynthesisUtterance` is missing, or playback fails, the app shows a
  visible, friendly fallback message and learners can continue using the written clue.
- Speak Answer additionally requires `SpeechRecognition` or `webkitSpeechRecognition` (available in
  recent Chrome, Edge, and Safari; Firefox may not offer it). The browser asks for microphone
  permission when you press the button. Denied permission, missing microphone, or unsupported
  browsers show a friendly message, and typed spelling still works fully without audio,
  microphones, or speech-to-text support.
- Recognized text is shown in the spelling box for review and must be submitted manually; no audio
  is recorded, stored, or uploaded.

## Local storage and privacy

All state (preferences, attempts, streaks, in-progress session, Word Bank, and local contest
results) is stored in this browser under the key `spellstreak.state.v1`. Missing, malformed, or
outdated data is parsed defensively and falls back to defaults.

- Nothing is sent to a server; there are no accounts, analytics, or personal data collection.
- Progress stays on this device only. Clearing browser storage, using private mode with restricted
  storage, or switching browsers/devices will remove or isolate progress.
- **Settings** includes a confirmed "Reset all local data" action; it cannot be undone.

## Project structure

```text
src/
  components/  AppShell, reusable buttons/cards/inputs, GradePicker, FeedbackMessage, etc.
  pages/       Home, Practice, Word Bank, Review, Progress, Lightning, Settings, Contest pages
  data/        Typed models and the bundled grade-based word set with runtime validation
  hooks/       useAppState, usePracticeSession, useSpeech, useSpeechRecognition
  utils/       answer checking, session progression, word selection, lightning config,
               dates, progress, word bank helpers, contest setup, storage
  styles/      CSS design tokens, base styles, reusable components, responsive layout
  *.test.ts    Vitest suites next to the logic they cover
```

## Screenshots

No screenshots are bundled in this repository. To view the app locally, run `npm run dev` and open
the printed URL.
