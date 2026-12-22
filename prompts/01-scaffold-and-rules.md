You are starting a new project in this empty git repository: "People Hub", a modern HR web app. This first task
sets up the rules, tooling and skeleton only. Feature work comes in later tasks.

## 1. Write AGENTS.md (project rules) with exactly these rules

Create `AGENTS.md` at the repo root. Every later task must follow it. Content:

### Stack
- Frontend: React 19, TypeScript, Vite, TanStack Router (file-based routes via `@tanstack/router-plugin`),
  TanStack Query, TanStack Table, TanStack Form, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react` icons, `zod`.
- Backend: Node 22, Hono (`hono` + `@hono/node-server`), SQLite through Node's built-in `node:sqlite`
  (`DatabaseSync`), `zod` validation. Run with `tsx`.
- Tests: Vitest.
- Shared request/response contracts: zod schemas in `src/shared/contracts/`, imported by client and server.

### Architecture (clean architecture, enforced)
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

### Code rules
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

### Commands
- `npm run dev` starts API (port 3101) and web (port 3100) together; Vite proxies `/api` to 3101.
- `npm run check`, `npm run build`, `npm test`.

## 2. Create the tooling and skeleton

- `package.json` (type module, private) with scripts: `dev` (runs `dev:api` and `dev:web` together with
  `concurrently`), `dev:api` (`tsx watch src/server/main.ts`), `dev:web` (`vite`), `typecheck`, `lint`,
  `check:loc`, `test` (`vitest run`), `check` (all four), `build` (`tsc -b && vite build`), `start`.
- `tsconfig.json` with project references or separate configs for client, server and node tooling, all strict as above.
- `eslint.config.js` (flat config, typescript-eslint `strict` + react-hooks + the import rules + `max-lines`).
- `vite.config.ts`: react plugin, TanStack router plugin (routesDirectory `src/client/routes`,
  generatedRouteTree `src/client/app/routeTree.gen.ts`), Tailwind v4 plugin, port 3100, `/api` proxy to 3101.
  Exclude the generated route tree from lint and line checks.
- `index.html`, `src/client/main.tsx`, `src/client/app/` (router, query client, root layout), one placeholder
  route `/` that renders "People Hub".
- `src/server/main.ts` + `src/server/interface/http/app.ts` with `GET /api/health` returning `{ "status": "ok" }`.
- `scripts/check-loc.mjs` as described.
- `.gitignore`: node_modules, dist, data/*.db, .npm-cache, coverage.
- Use `npm_config_cache=.npm-cache` if the default npm cache is not writable. Install every dependency with
  `npm install`.

## 3. Verify

Run `npm run check` and `npm run build` and fix everything until both pass. Then briefly start
`npx tsx src/server/main.ts` and `curl localhost:3101/api/health`, and stop it again.
Do not commit. End with a short summary of the files you created.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+". New files
use "*** Add File".
