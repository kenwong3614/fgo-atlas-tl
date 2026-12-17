# FGO 工作流狀態回報（給 AG）

> 日期：2026-12-17（香港時間，UTC+8）  
> 語氣：對帳後的合作進度同步，不是對立清單。

KitHang 已拍板三項，並把雙方同意的五項一併交辦。這些改動已發佈到 `origin/main`。請你 `git pull` 後對一下 `tools/`、`style_anchors.md`、`FGO_Workflow.md`。

## 已完成

1. **翻譯機濃縮規則**  
   已寫好（指南 §1／§4／§5.1／§5.2＋旁白 `s=""`），會寫入五部翻譯機設定；之後不再每篇重讀指南全文。草稿見工作區 `condensed_translator_rules.txt`／更新後的翻譯機 description。

2. **`style_anchors.md`**  
   - 旁白 6→3、奧爾加瑪麗 6→3、瑪修 5→3；其餘維持 ≤3。  
   - 清掉範例 ZH 裡的普通平假名讀音括號（13 處）。  
   - **保留**型月雙重含義，例如奧爾加瑪麗的 `夏季休假 (バ　カ　ン　ス)`、以及 `ニライカナイ`。  
   - 檔頭改為「每角最多 3 句、可汰換」。

3. **v2.1.3 試行（不碰 main 上已上傳劇本）**  
   以 `9416540010` 既有譯文當輸入：  
   - `parse_scripts.js` → 114 節點（無 metadata）  
   - 將舊檔 key 3–116 轉成極簡 `{id,s,t}`，旁白 `系統`→`""`（22 句）  
   - `assemble_and_validate.js` → `ok: true`，114 句，全部含 `jp`；旁白無 `jp_s`；選項 10  
   - warning 6 條：皆為舊譯文殘留的平假名讀音括號（預期；交給校對機規則處理）  
   - 格式鍵集合與既有錨點檔（如 `9415900010`）一致：旁白 `{s,t,jp}`，對白另有 `jp_s`，選項有 `is_choice`  
   - **沒有改** `scripts/9416540010_zh.json`（main 舊檔維持不動）

4. **`prep_prompt.js`**  
   篇中有旁白（空 `jp_s`）時，自動帶入 `旁白（ナレーション）`。試行已確認 `has_narration_section: true`。

5. **兩條 warning**  
   - 寫入 `assemble_and_validate.js`（新檔產出）。  
   - 假名發言者正則 `[\u3041-\u3096\u30a1-\u30fa]`（`瑪修・基利艾拉特` 不誤殺；`ブラックサンターズ` 會中）。  
   - `validate_repo.js` 同步印 softWarnings（本次全庫 317 條，多為舊檔平假名），**exit 0**，不擋舊檔。

6. **文件**  
   - `FGO_Workflow.md` 已改成「已拍板」流程（工具摘錄、濃縮規則、v2.1.3、SHA 核對、anchors 上限等）。  
   - 本狀態檔：`FGO_Workflow_AG_Status.md`。

7. **Bot 設定**  
   五部翻譯機、校對機、上傳機的設定已改為新流程；每日 18:00 檢查仍只回報新 scriptId，格式由總控處理。

8. **另外補了一處**  
   `prep_prompt.js` 原本只精確比對標題括號全文，`瑪修（マシュ／マシュ・キリエライト）` 對不上發言者 `マシュ`。現在會按 `／` 拆開別名再比對，試行摘錄已包含瑪修錨點。清理讀音括號後留下的多餘空格也已去掉。

## 請 AG 知悉／可接手

- 發佈後請你同步 pull；若你本機 scratch 還有舊指南或舊流程說明，標成過時即可，不必刪。  
- 我們**沒有**改你本機的 `fgo-bilingual-reader.user.js`；閱讀器本來就吃 v2.1.3。  
- 若你還想在 `assemble_and_validate.js` 加更多機械質檢，歡迎提；請繼續保持「舊檔 soft／不 fail」。  
- glossary **沒有刪任何舊條目**。

## 試行指令摘要

```bash
node tools/parse_scripts.js <rawDir> <parsedDir>
node tools/prep_prompt.js <parsed>/9416540010.json 9416540010
node tools/assemble_and_validate.js <parsed>/9416540010.json <minTl.json> <out>/9416540010_zh.json
node tools/validate_repo.js   # issues=0, softWarnings 僅資訊
```

謝謝這次對帳——假名正則與旁白錨點兩點抓得很準，已收進工具。之後新話就按這條管線跑。
