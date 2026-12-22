# People Hub - Project Rules

These rules are binding for every change to this repository. Every task must keep `npm run check`
(typecheck + lint + line-count check + tests) and `npm run build` green.

## Stack
- Frontend: React 19, TypeScript, Vite, TanStack Router (file-based routes via `@tanstack/router-plugin`),
  TanStack Query, TanStack Table, TanStack Form, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react` icons, `zod`.
- Backend: Node 22, Hono (`hono` + `@hono/node-server`), SQLite through Node's built-in `node:sqlite`
  (`DatabaseSync`), `zod` validation. Run with `tsx`. One port only (3100, env `PORT`): the single
  Node HTTP server (`src/server/interface/http/server.ts`, composed in `main.ts`) serves `/api/*` to the
  Hono app and everything else to Vite middleware in dev or `dist/client` static files with SPA fallback in
  production.
- Tests: Vitest.
- Shared request/response contracts: zod schemas in `src/shared/contracts/`, imported by client and server.

## Architecture (clean architecture, enforced)
```
src/
  shared/contracts/      zod schemas + inferred types for API payloads (no runtime deps besides zod)
  server/
    domain/              entities, value objects, domain errors. Pure TS; imports nothing outside domain/
    application/         use cases (one file per use case or per small group) + repository interfaces (ports)
    infrastructure/      sqlite connection, migrations, seed, repository implementations
    interface/http/      Hono app, route modules per resource, error mapping, request validation
    main.ts              composition root: build db, repos, use cases, http app, start server
  client/
    app/                 router, query client, providers, root layout
    routes/              TanStack file routes ONLY (thin: createFileRoute + loader/params + render a page)
    features/<feature>/  api.ts (fetch + query options), hooks, components, pages for one feature
    shared/ui/           design-system components (Button, Card, Input, Select, Badge, Table, Dialog, ...)
    shared/lib/          http client, formatting, small utilities
```
Dependency rules:
- `server/domain` imports nothing from other layers. `server/application` imports only domain and contracts.
  `server/infrastructure` and `server/interface` may import application and domain. Only `main.ts` wires
  everything together.
- `client/*` never imports `server/*`. `server/*` never imports `client/*`. Both may import `shared/contracts`.
- `client/routes` imports pages from `client/features`. Features may import `shared/ui` and `shared/lib`, never
  another feature's internals.
- Enforce these with ESLint `no-restricted-imports` patterns per folder.

## Code rules
- **No source file may exceed 500 lines.** Enforced by ESLint `max-lines` (500, counting all lines) and by
  `scripts/check-loc.mjs`, which fails if any file under `src/`, `scripts/` or root config exceeds 500 lines.
  Split files before they reach the limit.
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`,
  `noFallthroughCasesInSwitch: true`. No `any` (ESLint error), no `@ts-ignore`, no non-null assertions.
- Functions do one thing; prefer pure functions; no default exports except where a tool requires it (configs).
- Server data on the client lives only in TanStack Query. Forms use TanStack Form + zod. Tables use TanStack Table.
- All API input is validated with the shared zod schemas. Errors return `{ "error": { "code", "message" } }`
  with correct HTTP status codes.
- Styling: Tailwind utility classes only, design tokens in `src/client/app/styles.css` (`@theme`). No inline styles.
- Every change must pass `npm run check` (typecheck + lint + line-count check + tests) and `npm run build`.

## Commands
- `npm run dev` starts the single server on port 3100 (`PORT`); `npm run start` runs it in production.
- `npm run build` typechecks and builds the client to `dist/client`; `npm run check` and `npm test` for checks.
