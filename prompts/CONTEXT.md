# How Codex handles K2's context window

How Codex CLI kept a long agent session within the context window of `IFM/K2-Horizon-375B-A23B` while building
this app, and where it broke. Every number below comes from Codex's own session logs (`~/.codex/sessions/*.jsonl`,
`token_count` and `compacted` events) for the runs in [results.md](results.md).

## The settings

| Setting | Value | Where it comes from |
|---|---|---|
| Model's real maximum | 524,288 tokens | IFM `/v1/models` → `max_model_len` |
| Window given to Codex | 262,144 tokens | `model_context_window` in `~/.codex/config.toml` (chosen to stay well below the max) |
| Window Codex actually uses | 249,036 tokens | 95% of the above (`effective_context_window_percent: 95` in the model catalog) |
| Auto-compact threshold | 235,000 tokens (runs 01–02), then **150,000** (03 onward) | `model_auto_compact_token_limit` |
| Tool output cap | 10,000 tokens per output (~40K characters) | `truncation_policy` in the model catalog |

K2's own window isn't small. What's small is the share of it the model can use **reliably for tool calls**: see
"Where it broke" below.

## How Codex fits a long task into the window

Codex has no server-side memory. **Every request resends the whole conversation**: system instructions, tool
definitions, `AGENTS.md`, every message, every tool call and every tool output so far. So the context grows with
each step, and Codex manages it in three ways.

1. **A fixed base of about 13K tokens.** The first request of every run was 12.8K–14.8K tokens: Codex's
   instructions, about 14 tool definitions, the environment block and `AGENTS.md`. Each request after that adds the
   model's last reply plus the tool output it asked for.

2. **Truncating big tool outputs.** A single command output is capped at 10K tokens (about 40K characters). Large
   outputs (a long `tsc` error list, a big file, `npm install` logs) are cut in the middle with a "truncated" marker,
   so one command can't fill the window. This happened 1–2 times per long run; the largest stored output was 40,212
   characters, right at the cap.

3. **Auto-compaction.** When the context passes the threshold, Codex pauses the task, asks the model to summarise
   the work so far, and replaces the whole history with:
   - a short preamble ("Another language model started to solve this problem and produced a summary…"),
   - the summary (5–8K characters),
   - the original user prompt and the latest messages (4 items in total).

   The next request then starts almost fresh:

   | Run | Context before compaction | First request after |
   |---|---|---|
   | 04 frontend | 146,921 | 15,369 |
   | 06 features | 146,485 | 14,750 |

   That's a 90% drop. The cost: details that weren't in the summary (exact error messages, file contents it read
   earlier) are gone, so the model re-reads files after compacting.

## Context growth per run

| Run | Requests | Context at start → peak | Compactions | Input tokens sent (sum of all requests) | Cached |
|---|---|---|---|---|---|
| 01 scaffold | 125 | 12.8K → 132K | 0 | 9.5M | 99% |
| 02 backend | 185 | 13.8K → **210K** | 0 (threshold was 235K) | 26.5M | 99% |
| 03 backend-finish, try 1 | 3 | 13.0K → 15K | 0 | 0.04M | 93% |
| 03 backend-finish, try 2 | 121 | 13.1K → 92K | 0 | 7.3M | 99% |
| 04 frontend | 280 | 13.3K → 150K → 94K | 1 | 23.1M | 98% |
| 06 features | 132 | 13K → 149K → 65K | 1 | 10.6M | — |

A typical step adds about 1K tokens, so a 150-step run reaches 150K and triggers a compaction.

## Where it broke

1. **Long context breaks tool calling.** In run 02 the model made 98 correct `apply_patch` calls. On the 99th, at
   ~210K context, it wrote the call as raw text (`<ifm|tool_calls>…`) instead of a real tool call, and Codex took
   that as the final answer and stopped. After lowering auto-compact to 150K, no run went past ~150K and none broke
   that way. **In practice, keep K2 agent sessions below ~150K tokens.**
1b. **Output can degenerate before the threshold.** In run 07 (compaction at 150K, already compacted once at ~149K),
   at ~145K the model produced a garbled tool call: a tool name in mixed languages
   (`execute调用 принимает только эти параметры`) and malformed markup (`</ifm|arg_value>` before `<ifm|arg_key>`).
   Auto-compact was lowered to 120K after that.
2. **Invented tool names, at any context size.** Run 03 (try 1) called `plan_mode` on its first turn at 15K context.
   Run 06 called `exec_patch` at 65K, shortly after a compaction. Neither tool exists, so the gateway returned them as
   text and the run ended. Listing the real tools at the top of each prompt reduced this but didn't remove it.
   Compaction doesn't cause it, but the model is working from a summary at that point, which seems to make it a
   little less anchored.
3. **The daily token quota, not the window.** Because every request resends the whole history, a 280-request run
   sends 23M input tokens even though its context never passed 150K. Caching makes that fast (98–99% cache hits),
   but the IFM plan counts the tokens: 100M per day. Day 1 used ~101M (66.5M for this app, 34.3M for another
   project), and run 04 was cut off with `429 Daily token quota exceeded`. (The quota was raised to unlimited on day 2, so
later runs weren't limited by it; a harness should still assume a limit exists.)

## Other things learned while making Codex work with K2

These came from earlier sessions in the same setup (a storefront redesign in another repo) and from the gateway
itself.

- **Undeclared tools leak as text.** Codex's built-in prompt tells every model to "use the `apply_patch` tool", but
  for a model it doesn't know (K2), Codex leaves `apply_patch` out of the tool list. K2 is trained to use that tool,
  so it calls it anyway. The gateway's tool-call parser only turns calls to **declared** tools into tool-call items,
  so the call comes back as a plain message containing `<ifm|tool_calls>` markup, and Codex ends the turn. That was
  the first error seen in the Codex app. It had nothing to do with context length (that session was at ~58K).
- **Grammar tools are rejected.** Codex's real `apply_patch` is a custom tool with a Lark grammar. The IFM backend
  returns `400 Custom tools with a grammar format are not supported`, but accepts the same tool with
  `{"type": "text"}`, and then returns proper `custom_tool_call` items.
- **Workaround used for this app:** a small local proxy (`ifm_proxy.py`, about 100 lines) between Codex and the
  gateway rewrites grammar-format custom tools to text format, with the grammar copied into the tool description.
  With it, run 02 made 98 `apply_patch` calls in a row without a problem.
- **Prompt-only fixes don't hold.** Rewriting Codex's instructions to say "there is no apply_patch tool, use
  exec_command with a heredoc" worked for tiny tasks and failed on the first edit of a real one. Training beats
  instructions; give the model the tool it expects.
- **Patch quality.** In small tests K2 sometimes wrote a patch that kept the old line as context and added the new
  one, instead of replacing it (`title: old` + `title: new`). Codex applies such a patch without complaint, so only
  tests or a re-read catch it.
- **Model metadata matters.** Without a catalog entry for the model, Codex warns "Model metadata … not found" and
  uses fallback settings (no apply_patch, generic instructions). A `model_catalog_json` entry for K2 fixes the
  warning and lets you choose the tool type, context window and truncation.
- **Codex's "tokens used" isn't what the gateway counts.** Codex printed ~141K "tokens used" for run 01, while the
  requests in that run carried 9.5M input tokens (99% cached). The quota counts the latter.
- **Replayed tool calls need reasoning items.** On `/v1/responses`, K2 Horizon rejects a history containing an
  assistant tool call without a reasoning item (`400 Assistant message is missing a thinking field`). The OpenAI API
  accepts it. Codex works only because it stores and replays every reasoning item. A harness that trims history
  (for example dropping reasoning after compaction) must insert an empty `{"type":"reasoning","summary":[]}` before
  each assistant turn.
- **The long-context leak is intermittent.** Replaying run 02's leaked `apply_patch` call directly against the
  gateway returned a proper tool call in 11 of 11 tries, at small context, 164K and 216K tokens. So ~210K doesn't
  break tool calls on its own; it makes failures more likely over hundreds of calls. One more observation: at 216K,
  asked to use `apply_patch`, the model chose `exec_command` instead in 4 of 4 tries. It drifts towards its most-used
  tool.
- **Stream endings look like errors but aren't.** Codex closes the HTTP connection as soon as it receives the final
  `response.completed` event, before the stream's last empty chunk arrives. A proxy (or harness transport) that then
  writes that last chunk gets "broken pipe". Logged naively, this looked like 175 failed requests (502) out of 1,640.
  With proper logging, every case had already streamed the full response (145–256 KB). Not a gateway error; a
  harness should treat a client-side close after `response.completed` as success.
- **No visual feedback.** Codex's sandbox can't launch a browser (`bootstrap_check_in … Permission denied` when
  starting Chrome), so CSS fixes are reasoned, not observed. In run 09 it fixed one real cause of a horizontal
  overflow but missed a second one inside a card. What worked was giving it the measured box tree from a real
  browser: each element's width and right edge, and the element that overflowed. A harness should offer a
  screenshot or DOM-measurement tool, or the agent will declare layout bugs fixed without seeing them.
- **Running Codex non-interactively:** `codex exec` waits for stdin when it isn't a terminal, so pass `</dev/null`.
  In the `workspace-write` sandbox, `.git` is read-only (no commits) and `kill` is blocked (a dev server it starts
  can't be stopped), so commits and pushes need `danger-full-access`, run by a person.

## Implications for an agent harness

1. **Budget the context at about 150K for K2,** not the 524K maximum. Compact (summarise and restart) at that point.
   Compaction from 147K to 15K worked well here.
2. **Declare every tool the model is trained to use,** in a format the backend accepts. Prefer accepting plain-text
   custom tools server-side to rewriting them in the client.
3. **Recover from leaked tool calls instead of ending the turn.** If an assistant message contains
   `<ifm|tool_calls>` markup, the harness can parse it into a tool call, or reply with "that tool doesn't exist; the
   available tools are …" and continue. Here, every leak silently ended a run that was otherwise fine.
4. **Validate tool names** and answer unknown ones (`plan_mode`, `exec_patch`) with an error message listing the
   real tools, rather than stopping.
5. **Keep reasoning items in replayed history** (or insert empty ones) when talking to K2 Horizon, or the request
   fails with 400.
6. **Cap tool outputs** (about 10K tokens each) so one command can't flood the context.
7. **Count total input tokens per day, not just context size.** Resending the full history means about 20M input
   tokens for a 250-step session. Use prompt caching, and plan quotas around it.
8. **Give the model the installed library versions** (or let it read type definitions). K2 wrote TanStack Form v0
   and older Router APIs against v1.33 / 1.171.
9. **Keep tasks small and verify between them.** Type-checking and a browser check caught everything the model
   missed. Runs that ended on a leaked tool call left code that didn't compile, with no warning, and the model can't
   see layout bugs.

## What helped

- **Small, focused prompts.** Splitting the work into phases (scaffold, backend, frontend, features) and finishing
  each with a short follow-up prompt that names the exact errors kept every run well inside the window.
- **Auto-compact at 150K** instead of near the window size.
- **Naming the tools and APIs** in the prompt: the list of real tools, and the correct library APIs for the installed
  versions (the model's knowledge of TanStack Form v1 and Router 1.17x was out of date).
- **Running checks between phases** (`npm run check`, the browser) instead of trusting the model's summary: two
  layout bugs and all of the TypeScript errors were caught that way, not by the model.
