# Prompts used to build this app

Every prompt sent to Codex to create this HR app, in order. The goal is to see what the IFM model can and
can't do on its own, so each run's outcome is logged in [results.md](results.md). How Codex kept these long runs
inside K2's context window (and where that broke) is in [CONTEXT.md](CONTEXT.md).

## How each prompt was run

- Agent: OpenAI Codex CLI 0.151.0-alpha.7.2 (`codex exec`, non-interactive)
- Model: `IFM/K2-Horizon-375B-A23B` via the IFM gateway, reasoning effort `high`
- Context window set to 262144. Auto-compact was 235000 tokens for 01–02, lowered to 150000 for 03–07 (tool calls broke
  down at ~209K context in 02), then to 120000 from 08 on (a call broke at ~145K in 07)
- Routed through a local proxy (`~/.codex/ifm-proxy/ifm_proxy.py`) so Codex's `apply_patch` tool works with the
  gateway.
- Sandbox: `workspace-write` with network access (for `npm install`), working directory = this repo
- The prompts were written by a supervising agent, not by hand. Between phases, that agent ran the checks and the
  app, and wrote follow-up prompts for anything broken. It edited no code itself.

```bash
codex exec -C /Users/prakasa/Projects/ai-hrapp -s workspace-write \
  -c sandbox_workspace_write.network_access=true \
  -c model_catalog_json="/Users/prakasa/.codex/ifm-model-catalog-proxy.json" \
  -c model_providers.ifm.base_url="http://127.0.0.1:18080/v1" \
  -c model_auto_compact_token_limit=120000 \
  "$(cat prompts/NN-name.md)" </dev/null
```

## Order

| # | File | Purpose |
|---|------|---------|
| 01 | [01-scaffold-and-rules.md](01-scaffold-and-rules.md) | Project rules (AGENTS.md), tooling, strict TS/ESLint, 500-line check, skeleton |
| 02 | [02-backend.md](02-backend.md) | Domain, SQLite repositories, use cases, HTTP API, seed data, tests; switches to a single port (API + frontend on 3100) |
| 03 | [03-backend-finish.md](03-backend-finish.md) | Follow-up: 02 stopped on a leaked tool call at ~209K context; fix import paths + typed validation, verify single port |
| 04 | [04-frontend-foundation.md](04-frontend-foundation.md) | Design system, app shell, API client, dashboard |
| 05 | [05-frontend-finish.md](05-frontend-finish.md) | Follow-up: 04 was cut off by the daily token quota; fix the one build error and fill gaps |
| 06 | [06-features.md](06-features.md) | Employees, departments and leave request pages (plus two layout fixes found in the browser) |
| 07 | [07-features-finish.md](07-features-finish.md) | Follow-up: 06 stopped on an invented `exec_patch` tool with 62 TS errors from outdated library APIs; name the correct TanStack Form v1 / Router APIs |
| 08 | [08-features-fix-types.md](08-features-fix-types.md) | Follow-up: 07 fixed 60 of 62 errors, then stopped on a garbled tool call at ~145K; replace a hand-written `FieldApi<…any…>` type with `AnyFieldApi` |
| 09 | [09-fix-detail-route-and-departments-grid.md](09-fix-detail-route-and-departments-grid.md) | Browser test: the employee profile never showed (detail route nested under the list with no `<Outlet />`) and the departments grid overflowed |
| 10 | [10-fix-department-card-overflow.md](10-fix-department-card-overflow.md) | Browser check of 09: profile page fixed, but a department card's header row still overflowed its card; give the exact measured element |
| 11 | [11-initial-commit-and-push.md](11-initial-commit-and-push.md) | Initial commit and push to GitHub (run with full access, since the sandbox blocks `.git` writes) |

Follow-up fix prompts are numbered in the order they ran.
