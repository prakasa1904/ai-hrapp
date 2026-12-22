Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode` or other planning tool. Don't write tool-call
markup in your messages; call the tools. When you start a dev server to check something, stop it again before you
finish (use `npm run dev &` then `kill %1`).

Finish the frontend foundation task from prompts/04-frontend-foundation.md. The previous run was cut off by an API
quota limit just before it verified its work. Read AGENTS.md and prompts/04-frontend-foundation.md first. Don't
rewrite working code; check it and complete it. Don't change `src/server/`. Do not commit.

Already in place: 19 components in `src/client/shared/ui/` (including a toast folder), `shared/lib/http.ts` and
`format.ts` with tests, the app shell (`app/root.tsx`, `app/nav.ts`, `app/styles.css`), the dashboard feature
(`features/dashboard/`), placeholder pages for employees, departments and leave, a not-found page, and routes
`/`, `/employees`, `/departments`, `/leave`.

1. Fix the only build error: `src/client/app/root.tsx` around line 96 has two `onClick` props on the "Open navigation"
   button. Keep one.
2. Remove the empty `src/client/features/home/` folder if nothing uses it.
3. Compare what exists with every item in prompts/04-frontend-foundation.md (design tokens, each listed component,
   http client with zod validation and ApiError, formatting helpers, shell with sidebar and mobile drawer, query
   client defaults, toast provider, 404 page, dashboard sections with skeletons and error state). Add whatever is
   missing. Keep every file under 500 lines.
4. Run `npm run check` and `npm run build` and fix everything until both pass.
5. `rm -f data/hr.db`, start `npm run dev &`, curl `http://localhost:3100/` and `http://localhost:3100/api/dashboard`,
   then `kill %1`.

End with a short summary of what you fixed and added.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
