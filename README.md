# Tutorial Hell Breaker

Paste a YouTube programming tutorial and practise while you watch. Claude splits the video into
chapters from its transcript, and at the end of each chapter the video pauses for a checkpoint:

1. **Review**: up to 3 questions from earlier chapters, the ones you got wrong first.
2. **Quiz**: 3 to 5 multiple-choice questions on the chapter.
3. **Code**: a JavaScript or Python task with tests, when the chapter teaches something that fits one. A timer
   reveals 3 hints as you go. It never fails you.

You can skip any checkpoint and open it again later. Progress is saved to your account.

**Limits:** the video needs captions and can have about 3 to 4 hours of speech. Coding tasks
are in JavaScript or Python (standard library only).

**Cost:** opening a course that already exists is free. Each user can build one new course on the site's
Anthropic key. After that they add their own key, which pays for the build and has no limit. Finished
courses are shared with everyone.

## Setup

You need Node.js 22.18 or newer, a [Supabase](https://supabase.com) project and an
[Anthropic API key](https://platform.claude.com).

1. Install the packages and create your env file:

   ```bash
   git clone https://github.com/Rokerpro/THB.git
   cd THB
   npm install
   cp .env.example .env.local
   ```

2. Fill in `.env.local`:

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
   | `SUPABASE_SECRET_KEY` | Supabase secret key. Bypasses row level security, so keep it on the server |
   | `ANTHROPIC_API_KEY` | Pays for each user's free course. Server only. Set a spending limit on it |

3. Create the database tables:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

4. In the Supabase dashboard, under Authentication, turn on the Google and GitHub providers. Each one
   needs an OAuth app whose callback URL is `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   Then add `http://localhost:3000/auth/callback` to the allowed redirect URLs.

5. Run `npm run dev` and open <http://localhost:3000>.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm test` | Runs the unit tests. No keys or network needed |
| `npm run lint` | Runs ESLint |
| `npm run build` | Builds for production |
| `npm start` | Serves the production build |

The files in `supabase/tests` check the access rules, the free course rule and account deletion. Run them in the
Supabase SQL editor. They always end in an error so that nothing is saved: `RLS_OK`, `CLAIM_OK` or
`DELETE_OK` in the message means they passed.

## How it works

1. `POST /api/videos` takes the link. If the course already exists, it is returned right away.
2. Otherwise the server fetches the transcript and answers `pending`. Claude then writes the chapters,
   questions and tasks in the background, with long videos split into parts that run in parallel.
3. Every response is validated with Zod. Each coding task is run in a sandbox (QuickJS for JavaScript, CPython in WebAssembly for Python): the solution
   must pass the tests and the starter code must not. A broken task is rewritten up to twice, then
   dropped.
4. A user's own key is tried with a one-token request first. The server uses it in memory and never saves
   or logs it. It stays in the user's browser until they log out.
5. The page polls `GET /api/videos/[id]` until the course is `ready` or `failed`. Each course is
   generated once and shared by all users.

Learners' code never reaches the server. It runs in their browser, in a Web Worker inside a sandboxed
iframe with a time limit and no network access. Python is the one exception: it may load Pyodide from jsDelivr.

Quiz answers and task solutions are readable by any logged-in user, so don't build scores or
leaderboards on them as they are.

## Project structure

```
src/app/         Pages, login and the video API
src/components/  Player, quiz, code editor and other UI
src/lib/         Transcripts, generation, task checks, code runner, course rules (tests alongside)
supabase/        Database migrations and SQL checks
```

Built with Next.js, TypeScript, Tailwind CSS, Supabase, Monaco Editor and the Claude API.

## Deployment

The app is meant for Vercel. Set the four variables above there, and add
`https://<your-domain>/auth/callback` to the allowed redirect URLs in Supabase. Generation can take up
to 5 minutes after the response, so the host must allow functions to run that long (`maxDuration` in
`src/app/api/videos/route.ts`).
