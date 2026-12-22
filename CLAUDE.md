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

- YouTube only, captioned videos only, JavaScript coding tasks only (MVP).
- User code runs only in the browser (sandboxed iframe and Web Worker, with a timeout).
- Content is generated once per video and cached in the database.
- The timer reveals hints; it never fails the user. Skipping warns, never locks.
- Quiz answers and task solutions are readable by logged-in users (accepted for the MVP;
  revisit before adding scores or leaderboards).
- Stack: Next.js App Router, TypeScript, Tailwind, Supabase (with RLS), Monaco, Anthropic API,
  Zod, Vercel.

## Rules

- One task at a time, in plan order. Commit after each; don't start the next until it runs.
- The Anthropic and Supabase secret keys are server only. Secrets go in `.env.local`.
- Validate every Claude response with Zod before saving it.
- No libraries beyond the stack above without asking.
- The transcript library is used only in `src/lib/transcript.ts`.
- If the plan is wrong or unclear, say so and propose an alternative before building.

## Open questions

- How to check generated task code on the server: the plan says Node `vm`, which is not a
  security sandbox. Proposed `quickjs-emscripten`. Ask before building task 2.2.
