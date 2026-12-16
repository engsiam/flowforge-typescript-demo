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
- **Premium responsive UI** — dark-navy design system, gradient accents, sidebar on desktop,
  top navigation on mobile, loading skeletons, empty states and toast feedback on every action.

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | **TypeScript (strict mode, `noUncheckedIndexedAccess`)** everywhere |
| Frontend | **React 19 + Next.js 15 (App Router)**, Tailwind CSS |
| Backend | **Node.js REST API** via Next.js route handlers |
| Validation | **zod** schemas shared by client forms and server endpoints |
| Database | **PostgreSQL schema via Prisma** (`prisma/schema.prisma`); seeded in-memory repository for the zero-setup live demo |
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
    store.ts                 Repository interface + seeded in-memory implementation
    http.ts                  Uniform JSON responses and error envelope
    client.ts                Typed fetch wrapper for the REST API
prisma/schema.prisma         PostgreSQL data model (User/Project/Task/Activity)
tests/                       vitest suites (logic + schemas)
```

Design decisions worth noting:

- **One contract, both sides.** `src/lib/types.ts` and the zod schemas are imported by the React
  client *and* the Node API, so request/response shapes cannot drift.
- **Pure logic, tested.** Filtering, sorting, progress, overdue and stats live in `logic.ts`
  with no I/O, covered by unit tests.
- **Repository pattern.** API routes depend on a `Repository` interface. The demo ships a seeded
  in-memory implementation (instant start, realistic data); production swaps in Prisma/PostgreSQL
  without touching the routes or UI.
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

No database or environment variables are needed — the app boots with realistic seeded data
(4 projects, 16 tasks, 4 team members) through the in-memory repository.

### Scripts

```bash
npm run dev         # development server
npm run build       # production build (type-checked)
npm start           # run the production build
npm run typecheck   # tsc --noEmit (strict)
npm test            # vitest unit tests
npm run test:watch  # vitest in watch mode
```

## Enabling PostgreSQL

The production data model is ready in [`prisma/schema.prisma`](prisma/schema.prisma)
(`User`, `Project`, `Task`, `Activity` with enums, indexes and cascade rules).

1. Create a PostgreSQL database (local Docker, Neon, Supabase, Railway, …).
2. Copy `.env.example` to `.env` and set your connection string:

   ```bash
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/flowforge?schema=public"
   ```

3. Generate the client and create the tables:

   ```bash
   npm run db:generate
   npm run db:migrate -- --name init
   ```

4. Implement the `Repository` interface from `src/lib/store.ts` with Prisma calls
   (e.g. `prisma.project.findMany({ include: { tasks: true } })`) and export that instance
   instead of `InMemoryRepository`. API routes, validation, logic and the entire UI stay
   unchanged — that is the point of the repository boundary.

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

## Author

**Md. Shohrab Hossain** — Full-Stack Engineer, INFINISOFT TECHNOLOGY
[infinisoftech.com](https://infinisoftech.com) · [github.com/engsiam](https://github.com/engsiam) ·
[linkedin.com/in/md-shohrab-hossain-dev](https://linkedin.com/in/md-shohrab-hossain-dev)

© INFINISOFT TECHNOLOGY. Built with Next.js, TypeScript and Node.js.
