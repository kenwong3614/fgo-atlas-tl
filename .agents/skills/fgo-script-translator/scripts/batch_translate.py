"""
Reusable run_workflow script for batch-translating FGO scripts in fgo-atlas-tl.

Args:
    parsed_dir (str): Directory containing parsed <scriptId>.json files (relative to workspace or absolute).
    script_ids (list[str], optional): Specific scriptIds to translate. Defaults to all *.json in parsed_dir.
    batch_name (str, optional): Phase/label shown in logs.
    concurrency (int, optional): Parallel scripts per wave (default 5).
    chunk_threshold (int, optional): Max lines per single-call translation (default 165).
    chunk_size (int, optional): Lines per chunk when splitting long scripts (default 130).
    model (str, optional): Subagent model tier: "inherit", "pro", "flash", "flash_lite" (default "inherit").
    translator_type (str, optional): Subagent type name (default "fgo_translator").
    overwrite (bool, optional): Re-translate even if scripts/<id>_zh.json already exists (default False).
"""
import json
import subprocess
from pathlib import Path

WORKSPACE = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
SCRIPTS_DIR = WORKSPACE / "scripts"
SCRIPTS_DIR.mkdir(parents=True, exist_ok=True)

raw_parsed_dir = args.get("parsed_dir")
if not raw_parsed_dir:
    raise ValueError("args['parsed_dir'] is required (e.g. 'tmp_war/war_9205/parsed')")

PARSED_DIR = Path(raw_parsed_dir)
if not PARSED_DIR.is_absolute():
    PARSED_DIR = (WORKSPACE / PARSED_DIR).resolve()

MIN_DIR = PARSED_DIR.parent / "min"
MIN_DIR.mkdir(parents=True, exist_ok=True)

CONCURRENCY = int(args.get("concurrency", 5))
CHUNK_THRESHOLD = int(args.get("chunk_threshold", 165))
CHUNK_SIZE = int(args.get("chunk_size", 130))
MODEL = args.get("model", "inherit")
TRANSLATOR_TYPE = args.get("translator_type", "fgo_translator")
OVERWRITE = bool(args.get("overwrite", False))

TL_SCHEMA = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "id": {"type": "string"},
            "s": {"type": "string"},
            "t": {"type": "string"},
        },
        "required": ["id", "s", "t"],
    },
}


def is_done(script_id: str) -> bool:
    if OVERWRITE:
        return False
    out_path = SCRIPTS_DIR / f"{script_id}_zh.json"
    if not out_path.exists() or out_path.stat().st_size == 0:
        return False
    try:
        data = json.loads(out_path.read_text(encoding="utf-8"))
        return isinstance(data, dict) and len(data) > 0
    except Exception:
        return False


def build_chunk_prompt(prep_data: dict, lines_slice: list, chunk_label: str) -> str:
    anchors_block = prep_data["anchorText"].strip() or "（無額外錨點，依人物性格與 FGO 規範自然發揮）"
    glossary_block = prep_data["glossaryLines"].strip() or "（無額外專詞）"
    lines_text = "\n".join(lines_slice)
    return f"""翻譯 FGO 劇本 `{prep_data['scriptId']}`（{chunk_label}，共 {len(lines_slice)} 句）。
【絕對規則】禁止呼叫任何工具，直接在單輪內呼叫 `finish` 輸出 JSON 陣列 `[{{"id":"...","s":"...","t":"..."}}]`。
- `s` 必須嚴格對齊下方術語表；選項填 `"選項"`，無發言者留 `""`。
- 完整保留 `……`、`——`、`\\n` 換行與 `[%1]`；嚴禁用 ` / ` 當換行。
- 勿漏行、勿合併、勿重編 `id`。

### 術語表（本篇動態篩選 {prep_data['glossaryCount']} 筆）：
{glossary_block}

### 口吻錨點：
{anchors_block}

### 原文（格式 `id|speaker|jp`，`\\n` 代表換行）：
{lines_text}
"""


async def translate_one(script_id: str) -> dict:
    parsed_json = PARSED_DIR / f"{script_id}.json"
    out_path = SCRIPTS_DIR / f"{script_id}_zh.json"
    if is_done(script_id):
        return {"scriptId": script_id, "status": "skipped"}

    try:
        prep_res = subprocess.run(
            ["node", str(WORKSPACE / "tools" / "prep_prompt.js"), str(parsed_json), script_id],
            capture_output=True, text=True, encoding="utf-8", check=True,
        )
        prep_data = json.loads(prep_res.stdout)
        all_lines = prep_data["scriptLines"].splitlines()
        total = len(all_lines)

        if total <= CHUNK_THRESHOLD:
            prompt = build_chunk_prompt(prep_data, all_lines, "全篇")
            merged = await agent(
                prompt,
                schema=TL_SCHEMA,
                role=f"Translate {script_id}",
                type_name=TRANSLATOR_TYPE,
                model=MODEL,
            )
        else:
            chunks = [all_lines[i:i + CHUNK_SIZE] for i in range(0, total, CHUNK_SIZE)]
            chunk_results = await parallel(
                list(enumerate(chunks)),
                lambda idx_chunk: agent(
                    build_chunk_prompt(prep_data, idx_chunk[1], f"第 {idx_chunk[0] + 1}/{len(chunks)} 段"),
                    schema=TL_SCHEMA,
                    role=f"Translate {script_id} ({idx_chunk[0] + 1}/{len(chunks)})",
                    type_name=TRANSLATOR_TYPE,
                    model=MODEL,
                ),
            )
            merged = []
            for part in chunk_results:
                merged.extend(part)

        min_path = MIN_DIR / f"{script_id}_min.json"
        min_path.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8")

        val_res = subprocess.run(
            ["node", str(WORKSPACE / "tools" / "assemble_and_validate.js"), str(parsed_json), str(min_path), str(out_path)],
            capture_output=True, text=True, encoding="utf-8",
        )

        if val_res.returncode != 0:
            err_msg = (val_res.stdout + "\n" + val_res.stderr).strip()
            log(f"[{script_id}] First validation failed, running 1 repair pass: {err_msg[:300]}")
            repair_prompt = f"""修復 FGO 劇本 `{script_id}` 的翻譯 JSON 校驗錯誤。
禁止呼叫任何工具，直接修正並透過 `finish` 回傳完整 `[{{"id":"...","s":"...","t":"..."}}]`（必須包含全部 {total} 句）。

校驗錯誤：
{err_msg}

原文（共 {total} 句）：
{prep_data['scriptLines']}

先前回傳（請補齊/修正錯誤後完整輸出）：
{json.dumps(merged, ensure_ascii=False)}
"""
            repaired = await agent(
                repair_prompt,
                schema=TL_SCHEMA,
                role=f"Repair {script_id}",
                type_name=TRANSLATOR_TYPE,
                model=MODEL,
            )
            min_path.write_text(json.dumps(repaired, ensure_ascii=False, indent=2), encoding="utf-8")
            val_res = subprocess.run(
                ["node", str(WORKSPACE / "tools" / "assemble_and_validate.js"), str(parsed_json), str(min_path), str(out_path)],
                capture_output=True, text=True, encoding="utf-8",
            )
            if val_res.returncode != 0:
                return {"scriptId": script_id, "status": "failed", "error": (val_res.stdout + val_res.stderr).strip()}

        return {"scriptId": script_id, "status": "ok", "lines": total}
    except Exception as exc:
        return {"scriptId": script_id, "status": "failed", "error": str(exc)}


batch_name = args.get("batch_name", "FGO Batch Translation")
script_ids = args.get("script_ids")
if not script_ids:
    script_ids = sorted(p.stem for p in PARSED_DIR.glob("*.json"))

phase(batch_name)
results = []
for i in range(0, len(script_ids), CONCURRENCY):
    group = script_ids[i:i + CONCURRENCY]
    group_res = await parallel(group, translate_one)
    results.extend(group_res)
    for r in group_res:
        detail = f" ({r.get('lines')} lines)" if r["status"] == "ok" else (f" - {r.get('error', '')[:200]}" if r["status"] == "failed" else "")
        log(f"  {r['scriptId']}: {r['status']}{detail}")

ok_list = [r["scriptId"] for r in results if r["status"] == "ok"]
skip_list = [r["scriptId"] for r in results if r["status"] == "skipped"]
fail_list = [r for r in results if r["status"] == "failed"]

log(f"{batch_name} SUMMARY: ok={len(ok_list)}, skipped={len(skip_list)}, failed={len(fail_list)}")
if fail_list:
    log("FAILED DETAILS:", json.dumps(fail_list, ensure_ascii=False))
