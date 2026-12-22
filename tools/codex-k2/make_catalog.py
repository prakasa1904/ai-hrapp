#!/usr/bin/env python3
"""Build a Codex model catalog that includes IFM K2 Horizon.

Codex has no built-in metadata for IFM/K2-Horizon-375B-A23B, so it falls back to
defaults (no apply_patch tool, generic settings) and warns "Model metadata ... not
found". This script asks your installed Codex for its own catalog, copies the entry
of a standard (non code-mode) OpenAI model as a template, adapts it for K2 Horizon,
and writes a catalog containing K2 Horizon plus all the original models (so OpenAI
models keep working through a profile).

Usage:
    python3 make_catalog.py [--codex PATH] [--output PATH]

Then set in ~/.codex/config.toml:
    model_catalog_json = "<output path>"
"""
import argparse
import copy
import json
import os
import re
import shutil
import subprocess
import sys

SLUG = "IFM/K2-Horizon-375B-A23B"
CONTEXT_WINDOW = 262144  # the model allows 524288; tool calling is more reliable when sessions stay small
MAX_CONTEXT_WINDOW = 524288


def find_codex(explicit):
    candidates = [explicit, shutil.which("codex"), "/Applications/ChatGPT.app/Contents/Resources/codex"]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    sys.exit("Codex CLI not found. Pass --codex /path/to/codex.")


def load_catalog(codex):
    out = subprocess.run(
        [codex, "debug", "models", "-c", 'model_provider="openai"'],
        check=True, capture_output=True, text=True, stdin=subprocess.DEVNULL,
    ).stdout
    return json.loads(out)["models"]


def pick_template(models):
    # A model without code mode and without the "responses lite" protocol behaves like a
    # plain Responses API model, which is what the IFM gateway serves.
    plain = [m for m in models if m.get("tool_mode") is None and not m.get("use_responses_lite")]
    if not plain:
        sys.exit("No suitable template model in this Codex version's catalog.")
    preferred = [m for m in plain if m.get("slug") == "gpt-5.2"]
    return copy.deepcopy((preferred or plain)[0])


def adapt_instructions(text):
    text = re.sub(r"You are GPT-[\w.]+ running", "You are K2 Horizon running", text)
    return text.replace("Use `multi_tool_use.parallel` to parallelize tool calls and only this.", "")


def k2_entry(template):
    entry = template
    entry.update({
        "slug": SLUG,
        "display_name": "IFM K2 Horizon",
        "description": "IFM K2-Horizon-375B-A23B via the IFM gateway",
        "default_reasoning_level": "high",
        "supported_reasoning_levels": [{"effort": e, "description": e} for e in ("low", "medium", "high")],
        "apply_patch_tool_type": "freeform",  # Codex's real apply_patch tool
        "shell_type": "unified_exec",
        "tool_mode": None,
        "use_responses_lite": False,
        "supports_search_tool": False,
        "web_search_tool_type": "text",
        "input_modalities": ["text"],
        "support_verbosity": False,
        "default_verbosity": None,
        "default_reasoning_summary": "none",
        "additional_speed_tiers": [],
        "service_tiers": [],
        "upgrade": None,
        "availability_nux": None,
        "supports_image_detail_original": False,
        "context_window": CONTEXT_WINDOW,
        "max_context_window": MAX_CONTEXT_WINDOW,
        "effective_context_window_percent": 95,
        "multi_agent_version": None,
        "priority": 0,
        "truncation_policy": {"mode": "tokens", "limit": 10000},
    })
    entry["base_instructions"] = adapt_instructions(entry.get("base_instructions", ""))
    messages = entry.get("model_messages") or {}
    if isinstance(messages.get("instructions_template"), str):
        messages["instructions_template"] = adapt_instructions(messages["instructions_template"])
    return entry


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--codex", help="path to the codex binary")
    parser.add_argument("--output", default=os.path.expanduser("~/.codex/ifm-model-catalog.json"))
    args = parser.parse_args()

    models = load_catalog(find_codex(args.codex))
    others = [m for m in models if m.get("slug") != SLUG]
    catalog = {"models": [k2_entry(pick_template(others))] + others}
    with open(args.output, "w") as handle:
        json.dump(catalog, handle, indent=1)
    print(f"Wrote {args.output} with {len(catalog['models'])} models ({SLUG} first).")


if __name__ == "__main__":
    main()
