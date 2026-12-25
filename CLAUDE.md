@AGENTS.md

# Tutorial Hell Breaker

The user pastes a YouTube tutorial link. The app builds chapters and checkpoints from the
transcript. At each checkpoint the video pauses for review questions, a chapter quiz and a
timed coding task.

The full build plan is a PDF kept locally, not in git. `Task N.N` comments in the stubs refer
to its phases.

## Commands

- `npm run dev`
- `npm run lint`
- `npm test` (Node runs the `.ts` files directly, so `src/lib` uses relative imports ending in `.ts`)
- `npm run build`

## Decisions

- YouTube only, captioned videos only, JavaScript and Python coding tasks (per task, `tasks.language`).
- User code runs only in the browser (sandboxed iframe and Web Worker, with a timeout). Python uses
  Pyodide from jsDelivr, the one address its frame may reach.
- Content is generated once per video and cached in the database.
- The timer reveals hints; it never fails the user. Skipping warns, never locks.
- Quiz answers and task solutions are readable by logged-in users (accepted for the MVP;
  revisit before adding scores or leaderboards).
- Generated task code is checked on the server in QuickJS (`quickjs-emscripten`), not Node `vm`,
  which is not a security sandbox. It runs in a worker thread, so a hung check can be killed.
  Python is checked in CPython compiled to WebAssembly (`scripts/fetch-python.mjs`), never Pyodide,
  which reaches Node. `src/lib/python-wasm.ts` limits its system calls.
- Login is Google and GitHub only: they verify the email, so there are no passwords to reset.
- Each user builds one course on the site's Anthropic key (`has_free_course` in SQL), then brings their own
  key, without a limit. A failed run does not use up the free course, but the third try is the last.
- A user's key lives in their browser (`KeyField.tsx`, changed on `/profile`) and in server memory during the build. Never save or log it.
- About 3 to 4 hours of speech per video.
- Stack: Next.js App Router, TypeScript, Tailwind, Supabase (with RLS), Monaco, Anthropic API,
  Zod, Vercel.

## Rules

- One task at a time, in plan order. Commit after each; don't start the next until it runs.
- The Anthropic and Supabase secret keys are server only. Secrets go in `.env.local`.
- Validate every Claude response with Zod before saving it.
- No libraries beyond the stack above without asking.
- The transcript library is used only in `src/lib/transcript.ts`.
- If the plan is wrong or unclear, say so and propose an alternative before building.

## Video API

- `POST /api/videos` with `{ url, apiKey?, listed? }` answers `{ id, status }`. Generation runs after the response:
  poll `GET /api/videos/[id]` until `status` is `ready` or `failed`. Posting the link again
  retries a failed video, or one still pending after 10 minutes.
- Errors are `{ error }`: `not-logged-in`, `invalid-link`, `no-captions`, `unavailable`,
  `youtube-busy`, `video-too-long`, `needs-key`, `invalid-key`, `key-refused`, `claude-busy`, `not-found`.
- For the UI: `runTests` in `src/lib/runner.ts`, `pickReviewQuestions` in `src/lib/review.ts`.

## Frontend

- The design is the "THB" boards in the Penpot file (dark, pixel style). Boards 01 to 07 are an older
  style; login, profile and building follow their layout in the THB style.
- Colors are tokens in `globals.css`. Icons, logo and the pixel track are in `src/components/ui.tsx`.
- `progress.current_chapter` is the first chapter with an open checkpoint. Skipping also moves it on.
  `LinkForm` creates the `progress` row, and `/profile` lists those rows and can reset or delete them.
- `/library` and the home page list finished courses to guests too, through `getCourses` in `src/lib/library.ts`
  (secret key, cached for minutes). Never select transcripts or user ids there.
  The builder (`videos.created_by`) can hide a course from it (`videos.listed`). A hidden course still opens from its link.
- Task code: the draft is in `localStorage` per user and task, and the code that passed is in `attempts.code`.
  The draft wins when a task opens again.
- `/demo` is one checkpoint without login (`src/lib/demo.ts`). `/review` asks due questions from all courses
  (`pickDueQuestions`). Reports land in the `reports` table, which only the dashboard can read.
- Deleting an account keeps a hash of the email if the free course was used (`remember_free_course`).
  When you store something new about users, add it to `/privacy`.
- Checkpoint timing rules are in `src/lib/course.ts`.
- A link to a video that is not built yet goes to `/confirm?v=ID` first (board "THB 05"). Title and channel
  come from YouTube oEmbed (`src/lib/video-info.ts`), since `videos.title` is empty until generation ends.
