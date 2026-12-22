Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode` or other planning tool. Don't write tool-call
markup in your messages; call the tools.

Finish the backend task from prompts/02-backend.md. The previous run did most of it but stopped before verifying.
Read AGENTS.md and prompts/02-backend.md first. Don't rewrite working code; fix and complete it. Do not touch
`src/client/` and do not commit.

Current state: `npm run check` and `npm run build` fail with 38 TypeScript errors, all in
`src/server/interface/http/`. Two causes:

1. **Wrong relative import depth.** Files in `src/server/interface/http/routes/` import
   `../../../shared/contracts/...` and `../../../domain/...`, which is one level too short. From `routes/` the shared
   contracts are at `../../../../shared/contracts/` and the domain at `../../../domain/`. In
   `src/server/interface/http/validation.ts`, the domain is at `../../domain/`. Fix every import so it resolves; run
   `npx tsc -b` to find them all.
2. **Validation returns `unknown`.** `validation.ts` hands route handlers untyped values, so handlers pass `unknown`
   into use cases (errors like "Argument of type 'unknown' is not assignable to parameter of type
   'EmployeeListQuery'"). Make the helpers generic over the zod schema, for example
   `parseBody<S extends z.ZodTypeAny>(c: Context, schema: S): Promise<z.infer<S>>` and the same for query and params,
   so handlers get typed data. Don't use `as` casts or `any` to silence errors. In `server.test.ts`, parse JSON
   responses with the contract schemas instead of reading `unknown`.

Then complete what 02 asked for and check it all:
- The single-port server (`src/server/interface/http/server.ts` + `main.ts`): `/api/*` goes to Hono, and everything
  else goes to Vite middleware in dev or `dist/client` static files with SPA fallback in production, all on port 3100.
  `vite.config.ts` must no longer have the `/api` proxy, and the build output goes to `dist/client`.
- AGENTS.md: update the Commands and Stack sections for the single-port setup if they still mention two ports.

## Verify

1. `npm run check` and `npm run build` must both pass, with no TypeScript, lint or line-count errors.
2. `rm -f data/hr.db`, then start `npm run dev` in the background. Curl on port 3100: `/` (HTML), `/employees` (HTML),
   `/api/health`, `/api/dashboard`, `/api/departments`, `/api/employees?page=1&pageSize=5`,
   `/api/leave-requests?status=pending`, and `/api/unknown` (JSON 404 in the error shape). Check the seed data is
   there (6 departments, 48 employees). Stop the server.
3. `npm run build && npm start` in the background, and curl `/`, `/employees` and `/api/health` on port 3100. Stop it.
4. Delete `data/hr.db` at the end.

Keep each step small: fix one file or one group of errors, then re-run `npx tsc -b`. End with a short summary.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
