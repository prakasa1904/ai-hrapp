# People Hub

> [!IMPORTANT]
> **This app was built entirely by OpenAI Codex CLI running the IFM K2 Horizon model** (`IFM/K2-Horizon-375B-A23B`)
> through the IFM LLM gateway. Every prompt is in [`prompts/`](prompts). To run Codex the same way, follow
> [Configure Codex with IFM K2 Horizon](#-configure-codex-with-ifm-k2-horizon) below.

A modern HR web app: dashboard, employees, departments and leave requests. Frontend and API run together on one port.

## 🤖 Configure Codex with IFM K2 Horizon

Codex can use the IFM gateway as a model provider, but two things need setting up before it can edit files reliably:

1. **A model catalog entry for K2 Horizon.** Codex has no built-in metadata for this model. Without an entry it uses
   defaults: it leaves out its `apply_patch` file-editing tool and warns "Model metadata … not found". The model still
   tries to call `apply_patch`, so the call comes back as raw `<ifm|tool_calls>` text and the task stops.
2. **A small local proxy.** Codex sends `apply_patch` as a *custom tool with a grammar* (a Lark grammar describing the
   patch format). The IFM gateway rejects that with `400 Custom tools with a grammar format are not supported`, but
   accepts the same tool as plain text. The proxy rewrites grammar tools to text tools (the grammar goes into the tool
   description) and passes everything else through unchanged.

Both files are in [`tools/codex-k2/`](tools/codex-k2):

| File | What it does |
|---|---|
| [`make_catalog.py`](tools/codex-k2/make_catalog.py) | Builds `~/.codex/ifm-model-catalog.json` from your installed Codex: K2 Horizon with the real `apply_patch` tool, a 256K context window and low/medium/high reasoning, plus all of Codex's own models. |
| [`ifm_proxy.py`](tools/codex-k2/ifm_proxy.py) | A local proxy on `127.0.0.1:18080` that forwards requests to `https://api.ifm.ai` with the grammar → text rewrite. About 120 lines, Python standard library only. It stores no secrets: the API key is passed through from Codex's request header. |

### 1. Prerequisites

- **Codex CLI**: `npm install -g @openai/codex`. (The ChatGPT desktop app also ships one at
  `/Applications/ChatGPT.app/Contents/Resources/codex`.)
- **Python 3** (the macOS system `/usr/bin/python3` is fine).
- **An IFM API key** (`IFM-v1_...`) from the IFM platform console. Keep it out of source code and git.

### 2. Generate the model catalog

```bash
python3 tools/codex-k2/make_catalog.py
```

This writes `~/.codex/ifm-model-catalog.json` and prints its full path. Re-run it after you update Codex.

### 3. Run the proxy, and start it at every login (macOS)

```bash
mkdir -p ~/.codex/ifm-proxy && cp tools/codex-k2/ifm_proxy.py ~/.codex/ifm-proxy/
cat > ~/Library/LaunchAgents/ai.ifm.codex-proxy.plist <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>ai.ifm.codex-proxy</string>
  <key>ProgramArguments</key><array>
    <string>/usr/bin/python3</string><string>$HOME/.codex/ifm-proxy/ifm_proxy.py</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>$HOME/.codex/ifm-proxy/proxy.log</string>
</dict></plist>
EOF
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/ai.ifm.codex-proxy.plist
```

Check it's running: `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:18080/v1/models` should print `200`
(the model list is served through the proxy). Its log is `~/.codex/ifm-proxy/proxy.log`.

On Linux, run `python3 ~/.codex/ifm-proxy/ifm_proxy.py` as a systemd user service instead. The port and upstream can be
changed with the `IFM_PROXY_PORT` and `IFM_PROXY_UPSTREAM` environment variables.

### 4. Configure Codex

Back up `~/.codex/config.toml`, then add the lines below. Use the catalog path that step 2 printed, and put your API key
in `experimental_bearer_token`:

```toml
model_provider = "ifm"
model = "IFM/K2-Horizon-375B-A23B"
model_context_window = 262144            # K2 allows 524288; smaller sessions keep tool calls reliable
model_auto_compact_token_limit = 120000  # summarise the session before it gets long (see "Working well" below)
model_reasoning_effort = "high"          # IFM accepts low, medium or high only
model_catalog_json = "/Users/<you>/.codex/ifm-model-catalog.json"

[model_providers.ifm]
name = "IFM"
base_url = "http://127.0.0.1:18080/v1"   # the local proxy from step 3
experimental_bearer_token = "IFM-v1_your_key_here"
wire_api = "responses"

# Optional: keep your OpenAI setup available with `codex -p openai`
[profiles.openai]
model_provider = "openai"
model = "gpt-5.5"
```

Then keep the file private, since it holds your key:

```bash
chmod 600 ~/.codex/config.toml
```

**Why the key is in the config file:** the Codex desktop app is opened from the Dock or Finder, so it never sees
variables from `~/.zshrc`. With `experimental_bearer_token`, the CLI and the desktop app both read the key directly every
time they start. Restart the desktop app once (Cmd+Q, then open it) after editing the config. Never commit
`config.toml` or share it.

<details>
<summary>Alternative: keep the key out of the config (CLI only)</summary>

Replace `experimental_bearer_token = "…"` with `env_key = "IFM_API_KEY"`, and add
`export IFM_API_KEY="$(cat /path/to/your/ifm-credentials-file)"` to `~/.zshrc`. This works for `codex` in a terminal.
The desktop app won't see the variable unless you also run `launchctl setenv IFM_API_KEY "$IFM_API_KEY"` after each login.

</details>

### 5. Test it

```bash
mkdir -p /tmp/codex-k2-test && cd /tmp/codex-k2-test && printf 'title: old\n' > notes.txt
codex exec --skip-git-repo-check -s workspace-write "Change old to new in notes.txt" </dev/null
cat notes.txt   # → title: new
```

The output header should show `provider: ifm` and `model: IFM/K2-Horizon-375B-A23B`, with no "Model metadata not found"
warning and no `<ifm|tool_calls>` text in the reply. `</dev/null` matters: `codex exec` waits for stdin when it isn't
run from a terminal.

### Working well with K2 Horizon

From building this app (12 Codex runs). The details and numbers are in [`prompts/CONTEXT.md`](prompts/CONTEXT.md) and
[`prompts/results.md`](prompts/results.md).

- **Keep sessions small.** Tool calls got unreliable in long sessions: one run broke at ~210K tokens and one at ~145K.
  Auto-compact at 120K avoids that. Compaction shrank the context from ~147K to ~15K.
- **One phase per prompt,** and run the checks (`npm run check`, `npm run build`) between prompts. When a run stops
  early, start a short follow-up prompt that names the exact errors.
- **List the real tools at the top of a prompt:** "Use only `exec_command`, `apply_patch` and `update_plan`. There are
  no other tools." The model sometimes invents tools (`plan_mode`, `exec_patch`), and such a call ends the run.
- **Name library versions and APIs.** K2's knowledge lags new releases (it wrote TanStack Form v0 code against v1). Ask
  it to read the installed type definitions in `node_modules`.
- **Check the UI yourself.** Codex can't see the page. Give it measured details (element widths, the element that
  overflows) and it fixes layout bugs in one run.
- **Git needs full access.** In the `workspace-write` sandbox `.git` is read-only, so run git work with
  `codex exec -s danger-full-access …` yourself. The sandbox also blocks `kill`, so Codex can't stop a dev server it
  started.
- **Expect lots of input tokens.** Codex resends the whole conversation on every request (98–99% cached), so a
  250-step session sends ~20M input tokens. Check your plan's daily quota.

### Undo

Restore your `config.toml` backup, delete `~/.codex/ifm-model-catalog.json`, and stop the proxy:

```bash
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/ai.ifm.codex-proxy.plist
rm ~/Library/LaunchAgents/ai.ifm.codex-proxy.plist
```

## Run the app

Requires Node 22.

```bash
npm install
npm run dev          # API + frontend with hot reload on http://localhost:3100
```

The SQLite database (`data/hr.db`) is created and seeded on first start: 6 departments, 48 employees and 25 leave
requests. Delete it to start fresh.

```bash
npm run check        # typecheck + lint + 500-line limit + tests
npm run build        # production build to dist/client
npm start            # production server on http://localhost:3100
```

## Stack and architecture

- **Frontend:** React 19, TanStack Router (file-based routes), TanStack Query, Table and Form, Tailwind CSS v4, zod.
- **Backend:** Hono on Node's built-in SQLite (`node:sqlite`), with clean-architecture layers: domain → application
  (use cases) → infrastructure (SQLite) → interface (HTTP).
- **One port:** a single Node server sends `/api/*` to Hono, and everything else to Vite in development or to the built
  files in production.
- **Rules** (in [`AGENTS.md`](AGENTS.md)): strict TypeScript, no `any`, ESLint layer import rules, and no file over 500
  lines.
