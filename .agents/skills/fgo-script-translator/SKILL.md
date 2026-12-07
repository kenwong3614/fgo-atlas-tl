---
name: fgo-script-translator
description: >-
  Use this skill whenever the user pastes an Atlas Academy FGO script or war URL,
  provides an FGO scriptId, or asks to translate FGO story scripts into Traditional
  Chinese in fgo-atlas-tl. Enforces the token-saving API fetch, local parsing,
  dynamic glossary/anchor filtering, zero-tool single-turn translation, and QA
  validation pipeline.
---

# FGO Script Translator (Token-Saving Pipeline)

Follow this exact pipeline when translating single scripts or full events in `fgo-atlas-tl`.
For detailed localization rules and schema definitions, refer to [FGO_Translation_Guide.md](../../../FGO_Translation_Guide.md).

## Token-Saving Iron Rules

1. **Zero Browser Scraping**: NEVER open `apps.atlasacademy.io` with a browser subagent to read script text. Always fetch raw `.txt` directly from the Atlas Academy API via `tools/fetch_script.js` or `tools/fetch_war.js`.
2. **One-Time Glossary Audit Only**: For a new event (`fetch_war.js`), run `--stats` once, confirm all new speakers/terms into [glossary.json](../../../glossary.json) before translating, and NEVER re-search character names per script.
3. **Dynamic Context Filtering**: NEVER paste the entire `glossary.json` or `style_anchors.md` into translation prompts. Always run `tools/prep_prompt.js` to extract ONLY the terms and character anchors that appear in that script.
4. **Zero-Tool Single-Turn Translation**: Translation subagents MUST have write/MCP/subagent tools disabled and MUST NOT call `read_file` or `search_web`. Output ONLY minimal `[{"id","s","t"}]` (never repeat `jp`, `jp_s`, or `is_choice`). Split scripts with >165 lines into 130-line chunks.
5. **Local Anchor Backfill & QA**: Backfill `jp` / `jp_s` / `is_choice` locally via `tools/assemble_and_validate.js` and verify with `tools/validate_repo.js` before committing.

## Steps

### Single Script (e.g. `https://apps.atlasacademy.io/db/JP/script/9415900110`)

1. Fetch raw script (network required):
   ```powershell
   node tools/fetch_script.js <scriptIdOrUrl> tmp_war/run
   ```
2. Parse into 1:1 DOM-aligned JSON:
   ```powershell
   node tools/parse_scripts.js tmp_war/run/raw tmp_war/run/parsed --stats tmp_war/run/stats.json
   ```
   *(If `stats.json` shows important unconfirmed recurring speakers/terms, update `glossary.json` first.)*
3. Build minimal per-script prompt payload:
   ```powershell
   node tools/prep_prompt.js tmp_war/run/parsed/<scriptId>.json <scriptId>
   ```
4. Translate using a zero-tool translator subagent (embed `glossaryLines`, `anchorText`, and `scriptLines` from step 3; output `[{"id","s","t"}]` with `\n` for line breaks, never ` / `).
5. Assemble anchors & validate:
   ```powershell
   node tools/assemble_and_validate.js tmp_war/run/parsed/<scriptId>.json <minTlJsonPath> scripts/<scriptId>_zh.json
   node tools/validate_repo.js
   ```
6. Commit & push using clean, single-line git commands:
   `git add scripts/<scriptId>_zh.json` -> `git commit -m "..."` -> `git push origin main`.

### Full Event (`<warId>`)

Replace Step 1 with `node tools/fetch_war.js <warId> tmp_war/war_<warId>`, audit `stats.json` once into `glossary.json`, then batch-run Steps 3–5 in parallel chunks of 5 scripts via `run_workflow`.
