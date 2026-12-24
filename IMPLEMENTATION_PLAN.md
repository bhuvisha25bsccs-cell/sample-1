# SpellStreak Implementation Plan

This plan defines the approved implementation sequence for SpellStreak, a cheerful offline-first spelling practice web app for young learners. Work is delivered in small, reviewable commits with the exact messages below.

## Guardrails

- Preserve existing setup and any unrelated/uncommitted work.
- Keep the app local-first: browser storage only, no accounts, no personal identifying information, no backend.
- Prefer clear, accessible, child-friendly UI and typed, maintainable code.
- Reuse existing utilities/components before adding new dependencies.
- Run available checks after each phase/milestone and fix errors before committing.
- Do not stage, commit, or push without explicit approval.

## Phase 1: Foundation & Navigation

- `chore: initialize SpellStreak app`
  - Create the Vite + React + TypeScript app structure, base scripts, and project metadata.
- `feat: add responsive app shell and navigation`
  - Add the app shell, skip link, primary navigation, route handling, and page placeholders.
- `style: establish SpellStreak design system`
  - Add design tokens, base styles, reusable component styles, and responsive layout rules.
- `feat: build learner home dashboard`
  - Build the home dashboard with start/continue practice, daily goal, streak, words learned, and friendly entry points.
- `feat: add grade-level preferences`
  - Add optional grade and difficulty preferences with sensible defaults and local persistence.

## Phase 2: Word Data & Core Practice

- `feat: add grade-based spelling word data`
  - Add curated grade/difficulty word data with meanings/examples and runtime validation.
- `feat: select words by grade and difficulty`
  - Select practice words by grade and difficulty with safe fallbacks and recent-word avoidance.
- `feat: build spelling practice interface`
  - Build the practice screen with clue, typed answer, progress indicator, loading/empty states, and session summary.
- `feat: add spoken word pronunciation`
  - Add Play Word pronunciation via `SpeechSynthesis` with graceful fallback when unsupported or disabled.
- `feat: validate spelling answers`
  - Normalize/check answers (trim, case-insensitive), block empty submits, give friendly feedback, and keep spelling hidden before submission.

## Phase 3: Practice Flow, Motivation & Input

- `feat: add practice session flow`
  - Continue after correct answers; allow retry after incorrect answers plus a clearly labelled reveal/skip action.
  - Track question count, correct answers, and completion; prevent duplicate advancement.
  - Show session summary with restart.
- `feat: add practice streaks and rewards`
  - Track consecutive correct answers in a session and daily practice streaks using local calendar dates.
  - Show positive milestones with no shaming.
  - Keep celebration effects subtle/optional and respect reduced-motion preferences.
  - Store only required streak/progress data.
- `feat: add lightning round mode`
  - Add optional configurable short sessions with a visible timer.
  - Timing is informational with no harsh penalties.
  - Start timer only when the round begins; clean up timer on completion/navigation.
  - Keep standard practice untimed.
- `feat: add optional spoken answer input`
  - Add Speak Answer using `SpeechRecognition` / `webkitSpeechRecognition`.
  - Put recognized speech into an editable field that the learner reviews and submits manually.
  - Explain microphone permission, handle denial/unsupported browsers, and keep typing available.
  - Do not record or upload audio.
- `feat: create personal word bank`
  - Show saved words with meaning, grade, and review status.
  - Support practise, mark-reviewed, and remove actions.
  - Prevent duplicates and persist locally.

## Phase 4: Review, Progress & Preferences

- `feat: add mistake review practice`
  - Build Review Mistakes using the personal Word Bank.
  - Reuse practice feedback flow, update review status/counts after attempts, and provide a helpful empty state.
- `feat: add learner progress dashboard`
  - Show sessions completed, words attempted, correct answers, accuracy, current streak, and recent activity from real stored data.
  - Use honest zero states for new learners; do not invent history or misleading charts.
- `feat: add weekly activity summary`
  - Show current-week day-by-day activity and words practised from local session dates.
  - Handle week boundaries and inactive days.
  - Use text labels so information is not communicated by colour alone.
- `feat: add learner settings`
  - Add settings for grade, difficulty, sound, and optional celebration effects.
  - Persist preferences and apply them throughout the app.
  - Include clear labels, sensible defaults, and a confirmed reset-preferences action.
  - Do not collect personal identifying information.
- `feat: add spelling bee contest setup`
  - Create friendly local classroom contest setup for a teacher/organiser.
  - Configure title, grade, round length, and word difficulty; validate fields and show a preview.
  - Keep contest data local with no accounts, public rooms, or real-time networking.

## Phase 5: Contest Mode & Reliability

- `feat: implement local spelling bee mode`
  - Run a single-device spelling-bee round using contest settings.
  - Present one word at a time with pronunciation, answer submission, and score tracking.
  - Show round summary and allow restart or return to dashboard.
  - Do not expose answers early or imply online classmates are connected.
- `feat: persist learner data safely`
  - Centralise persistence behind a small typed storage utility.
  - Save preferences, progress, streaks, Word Bank entries, and contest data across refreshes.
  - Handle missing, malformed, or outdated data with defaults and guarded parsing.
  - Add confirmed local-data reset and explain that data stays in this browser/device.
- `a11y: improve accessibility across the app`
  - Audit semantic HTML, heading order, labels, button names, keyboard navigation, focus visibility, contrast, and screen-reader feedback.
  - Ensure timers and answer feedback are accessible and respect reduced-motion preferences.
- `fix: improve responsive and browser compatibility`
  - Fix narrow mobile, tablet, and desktop layout issues.
  - Add graceful fallbacks for unsupported speech APIs.
  - Keep controls touch-friendly and typed practice fully usable without audio/microphone support.
- `fix: handle app errors and empty states`
  - Handle missing data, unsupported browser APIs, storage failures, and invalid form entries.
  - Add helpful child-friendly error/empty states with recovery actions.
  - Hide technical stack traces from the UI and avoid losing saved progress.

## Phase 6: Testing, Polish & Release Readiness

- `test: cover core spelling app logic`
  - Add/expand deterministic tests for answer normalization/checking, grade/difficulty filtering, session progression, streak calculations, and storage parsing.
  - Run the full suite and fix failures.
- `docs: document SpellStreak setup and features`
  - Update README with purpose, features, stack, prerequisites, install/dev/build/test commands, browser speech support, and local-storage/privacy limitations.
  - Include screenshots only when real screenshots exist.
- `chore: verify production readiness`
  - Run production build, linting, and automated tests.
  - Fix TypeScript errors, console warnings, broken imports, and clear performance issues.
  - Verify a clean install using README steps and report exact commands/results.
- `chore: complete final SpellStreak review`
  - Review the full learner journey (first visit, grade selection, practice, pronunciation, answer feedback, session continuation, mistake saving, Word Bank review, Progress, Lightning Round, local spelling bee).
  - Fix blockers, ensure no secrets or personal data are committed, and confirm a clean working tree.
- `docs: prepare final release and GitHub handoff`
  - Add a final release checklist to README covering setup, build, lint, tests, responsive checks, speech-feature fallbacks, and local-data behaviour.
  - Confirm repository description/project structure are clear.
  - Add GitHub repository URL only after the repository exists.
  - Summarize completed features and known limitations; do not push unless explicitly requested.
