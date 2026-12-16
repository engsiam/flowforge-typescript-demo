# FlowForge — Team Project & Task Management

A production-style, full-stack **TypeScript** SaaS application: projects, tasks, a drag-and-drop
kanban board, live dashboard analytics and a full activity audit trail — built end to end by
**Md. Shohrab Hossain** ([INFINISOFT TECHNOLOGY](https://infinisoftech.com) ·
[github.com/engsiam](https://github.com/engsiam)).

> This project was built as a working proof of the exact stack in the Mhsoft Techs TypeScript
> Developer job post: TypeScript, responsive React/Next.js UI, Node.js REST APIs, clean
> maintainable well-tested code, PostgreSQL (Prisma), and Git.

## Screenshots

| Dashboard | Kanban board |
| --- | --- |
| ![FlowForge dashboard](screenshots/dashboard.png) | ![FlowForge kanban board](screenshots/board.png) |

| Tasks (search / filter / sort) | Projects |
| --- | --- |
| ![FlowForge tasks](screenshots/tasks.png) | ![FlowForge projects](screenshots/projects.png) |

## Features

- **Dashboard** — live stats from `GET /api/stats`: active projects, task counts, due-this-week,
  overdue detection, an SVG donut chart of tasks by status, per-project progress bars and the
  latest activity.
- **Projects CRUD** — create, edit, delete; status (active / on hold / completed), accent colors,
  search, computed progress per project.
- **Tasks CRUD** — title, description, project, assignee, status, priority, due date; inline
  status change, edit and delete.
- **Search + filter + sort** — server-side via query parameters (`search`, `status`, `priority`,
  `projectId`, `assigneeId`, `sortBy`, `sortDir`), validated by zod.
- **Kanban board** — four status columns, HTML5 drag-and-drop with optimistic updates, arrow
  buttons for touch devices, per-column quick-add, project filter.
- **Activity log** — every create/update/delete/status move recorded server-side with timestamps.
- **Modern dark UI** — near-black monochrome surfaces with one lime accent, bento-grid
  dashboard with sparkline, collapsible sidebar, Cmd+K command palette, slide-over task
  panel, loading skeletons, empty states and toast feedback on every action.
- **Real persistence** — PostgreSQL via Prisma in production (Neon); seeded in-memory
  fallback for zero-setup local development.

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | **TypeScript (strict mode, `noUncheckedIndexedAccess`)** everywhere |
| Frontend | **React 19 + Next.js 15 (App Router)**, Tailwind CSS |
| Backend | **Node.js REST API** via Next.js route handlers |
| Validation | **zod** schemas shared by client forms and server endpoints |
| Database | **PostgreSQL via Prisma** in production (Neon); seeded in-memory fallback when `DATABASE_URL` is unset |
| Tests | **vitest** unit tests for filtering/sorting, stats, overdue logic and zod schemas |
| Tooling | npm scripts for dev/build/typecheck/test, Git |

## Architecture

```
src/
  app/
    page.tsx                 Dashboard (client component, fetches /api/stats)
    projects/page.tsx        Projects CRUD UI
    tasks/page.tsx           Tasks CRUD + search/filter/sort UI
    board/page.tsx           Kanban board (drag & drop)
    activity/page.tsx        Activity log UI
    api/
      projects/route.ts          GET, POST
      projects/[id]/route.ts     GET, PATCH, DELETE
      tasks/route.ts             GET (search/filter/sort), POST
      tasks/[id]/route.ts        GET, PATCH, DELETE
      stats/route.ts             GET dashboard aggregates
      activity/route.ts          GET activity log
      users/route.ts             GET team members
  components/                Shell/nav, toast system, badges, modal, task form
  lib/
    types.ts                 Shared domain types (client + server contract)
    schemas.ts               zod request/query schemas + inferred input types
    logic.ts                 Pure business logic (filter/sort/stats) — unit-tested
    store.ts                 Repository interface + in-memory fallback + selection
    prisma-repo.ts           PostgreSQL repository (Prisma), used when DATABASE_URL is set
    seed-data.ts             Demo seed data shared by fallback and prisma/seed.ts
    http.ts                  Uniform JSON responses and error envelope
    client.ts                Typed fetch wrapper for the REST API
prisma/schema.prisma         PostgreSQL data model (User/Project/Task/Activity)
prisma/migrations/           SQL migrations (applied with prisma migrate deploy)
prisma/seed.ts               Idempotent demo seed (4 users, 4 projects, 16 tasks)
tests/                       vitest suites (logic + schemas)
```

Design decisions worth noting:

- **One contract, both sides.** `src/lib/types.ts` and the zod schemas are imported by the React
  client *and* the Node API, so request/response shapes cannot drift.
- **Pure logic, tested.** Filtering, sorting, progress, overdue and stats live in `logic.ts`
  with no I/O, covered by unit tests.
- **Repository pattern.** API routes depend on one async `Repository` interface with two
  implementations: `PrismaRepository` (PostgreSQL, selected automatically when `DATABASE_URL`
  is set — production on Neon) and a seeded in-memory fallback for zero-setup local dev and
  tests. Routes, validation, logic and UI are identical either way.
- **Honest errors.** Every failure returns a uniform envelope with proper HTTP status codes:
  `400` malformed JSON, `404` not found, `422` validation with per-field issues.

## REST API

All responses are JSON: `{ "data": ... }` on success,
`{ "error": { "code": "...", "message": "...", "issues": [...] } }` on failure.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/projects` | List projects with task counts + progress |
| POST | `/api/projects` | Create project (`201`) |
| GET | `/api/projects/[id]` | Get one project |
| PATCH | `/api/projects/[id]` | Partial update |
| DELETE | `/api/projects/[id]` | Delete project and its tasks |
| GET | `/api/tasks?search=&status=&priority=&projectId=&assigneeId=&sortBy=&sortDir=` | List tasks with search/filter/sort |
| POST | `/api/tasks` | Create task (`201`, foreign keys checked) |
| GET | `/api/tasks/[id]` | Get one task |
| PATCH | `/api/tasks/[id]` | Partial update (incl. board status moves) |
| DELETE | `/api/tasks/[id]` | Delete task |
| GET | `/api/stats` | Dashboard aggregates |
| GET | `/api/activity?limit=50` | Newest-first activity log |
| GET | `/api/users` | Team members (assignee picker) |

Example:

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"projectId":"project-website","title":"Ship the new landing page","priority":"high","dueDate":"2026-12-24"}'
```

## Getting started

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

No database or environment variables are needed locally — without `DATABASE_URL` the app
boots with realistic seeded data (4 projects, 16 tasks, 4 team members) through the
in-memory repository. Set `DATABASE_URL` and the same app runs on PostgreSQL.

### Scripts

```bash
npm run dev         # development server
npm run build       # production build (type-checked)
npm start           # run the production build
npm run typecheck   # tsc --noEmit (strict)
npm test            # vitest unit tests
npm run test:watch  # vitest in watch mode
npm run db:generate # generate the Prisma client
npm run db:migrate  # apply migrations (prisma migrate deploy)
npm run db:seed     # idempotent demo seed
```

## PostgreSQL in production (Neon)

Production persistence is wired, not aspirational: when `DATABASE_URL` is set, every API
route reads and writes PostgreSQL through Prisma (`src/lib/prisma-repo.ts`), including
activity logging inside the same transaction as each mutation. Without `DATABASE_URL`,
the seeded in-memory fallback serves local development and tests.

To run against a real database (Neon free tier works well):

1. Create a PostgreSQL database (Neon, Supabase, Railway, local Docker, …).
2. Set `DATABASE_URL` (see `.env.example`). On Vercel/serverless use Neon's **pooled**
   connection string with Prisma's pooling parameters:

   ```bash
   DATABASE_URL="postgresql://user:password@host.neon.tech/flowforge?sslmode=require&pgbouncer=true&connection_limit=1"
   ```

3. Apply the migration and seed the demo data:

   ```bash
   npm run db:migrate   # prisma migrate deploy — creates tables from prisma/migrations/
   npm run db:seed      # idempotent: 4 users, 4 projects, 16 tasks, activity entries
   ```

4. Deploy. The build script runs `prisma generate && next build`, so the Prisma client is
   generated on Vercel even though `.npmrc` skips install scripts.

The seed is safe to re-run: rows are upserted by stable id with no overwrite, so edits made
in the live app survive reseeding.

## Testing

```bash
npm test
```

Suites cover the core logic an employer cares about:

- `tests/logic.test.ts` — task filtering (status/priority/project/assignee/search), sorting
  (priority weight, due-date nulls sink last), immutability, project progress, overdue rules,
  dashboard aggregation incl. empty-data safety.
- `tests/schemas.test.ts` — zod create/update/query schemas: defaults, rejections for invalid
  enums, colors, dates, empty updates and unknown filter values.
- `tests/repository.test.ts` — repository selection (PostgreSQL when `DATABASE_URL` is set,
  in-memory otherwise) and in-memory CRUD with its activity trail.

## Author

**Md. Shohrab Hossain** — Full-Stack Engineer, INFINISOFT TECHNOLOGY
[infinisoftech.com](https://infinisoftech.com) · [github.com/engsiam](https://github.com/engsiam) ·
[linkedin.com/in/md-shohrab-hossain-dev](https://linkedin.com/in/md-shohrab-hossain-dev)

© INFINISOFT TECHNOLOGY. Built with Next.js, TypeScript and Node.js.
