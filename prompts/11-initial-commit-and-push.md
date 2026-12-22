Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode` or other planning tool. Don't write tool-call
markup in your messages; call the tools.

Create the initial commit of this repository and push it to GitHub. The remote `origin` is
`https://github.com/prakasa1904/ai-hrapp.git`, which is empty, and the local branch `main` has no commits yet. Do only
git work, plus a final check run. Don't change any source file.

Strict rules for the commit message:
- No AI or tool attribution of any kind: no "Co-Authored-By" trailers, no "Generated with ..." lines, no mention of
  Claude, Anthropic, Codex, OpenAI or ChatGPT, and no links to them. (The `prompts/` folder itself documents how the
  app was built; that's fine. Just don't add attribution to the commit.)
- Conventional commit style.

Steps:
1. Check `.gitignore` covers `node_modules/`, `dist/`, the whole `data/` folder (the SQLite database plus its
   `-wal`/`-shm` files: `data/*.db` alone isn't enough), `.npm-cache/`, `*.tsbuildinfo` and `coverage/`. If anything is
   missing, add it. That's the only file you may edit.
2. Run `npm run check` and `npm run build`. Both must pass; if either fails, stop and report without committing.
3. `git add -A`, then run `git status --short` and make sure nothing ignored, generated or secret is staged: no
   `node_modules`, `dist`, database files (including `*.db-wal`, `*.db-shm`), `.npm-cache`, `.env` files or API keys. Search the staged files for
   anything that looks like a key, for example `git diff --cached | grep -E "IFM-v1_|sk-[A-Za-z0-9]{20}"` must print
   nothing.
4. Commit everything on `main` as one commit with this message:

   ```
   feat: initial People Hub HR app

   - React 19 + TanStack Router/Query/Table/Form frontend with a Tailwind v4 design system
   - Hono API with clean architecture (domain, application, infrastructure, interface) on Node's built-in SQLite
   - single port: API and frontend served together on 3100 (Vite middleware in dev, static build in prod)
   - dashboard, employees, departments and leave requests, with seeded demo data
   - strict TypeScript and ESLint, layer import rules, 500-line limit per file, Vitest tests
   - prompts/ holds every prompt used to build the app and a log of each run
   ```
5. `git push -u origin main`.
6. Print `git log --oneline -1`, `git status -sb` and the number of committed files (`git ls-files | wc -l`).

If a git command fails because of sandbox or permission limits, stop and report the exact command and error. Don't
try to work around it.
