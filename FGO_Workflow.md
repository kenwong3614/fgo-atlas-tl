# FGO 劇本翻譯工作流（現行版，供 AG 審閱與優化）

> 文件目的：完整描述倉庫 `kenwong3614/fgo-atlas-tl` 目前實際運作的 FGO 日文劇本 → 繁體中文翻譯流程，讓外部 AI coding agent（AG）理解各角色分工、每日步驟、資料格式與規則，並一起優化。
> 整理日期：2026-12-17（香港時間，UTC+8）；同日稍後依 KitHang 拍板與 AG 對帳結果更新為「已決定」版本。
> 本文件描述的是「現行（已拍板）流程」。進一步變更仍需 KitHang 決定。

---

## 1. 專案概要

| 項目 | 內容 |
|---|---|
| 倉庫 | `https://github.com/kenwong3614/fgo-atlas-tl` |
| 產出 | 繁體中文譯文 `main/scripts/{scriptId}_zh.json`，供油猴（Tampermonkey）閱讀器在 Atlas Academy 頁面注入 |
| 日文來源 | Atlas Academy 靜態劇本，例如 `https://static.atlasacademy.io/JP/Script/94/9416/{scriptId}.txt` |
| 目前任務 | 日服聖誕活動「清麗の夜は仄かな淡雪のようで」（Atlas JP war 8414、event 80646） |
| 公開節奏 | 活動劇情每日 17:00 香港時間解鎖 |
| 每日檢查 | 2026-12-17 至 12-31，每日 18:00 香港時間執行 |
| 翻譯規範 | 倉庫 `main` 的 `FGO_Translation_Guide.md` 為權威；翻譯機日常使用寫入設定的濃縮規則（見 §7），不再每篇重讀全文 |

## 2. 資料與規範檔

### 2.1 權威來源

倉庫 `main` 是唯一權威來源，包含：

- `FGO_Translation_Guide.md`：總規範。
- `glossary.json`：術語真相來源。
- `style_anchors.md`：口吻範例庫；**每名重要角色（含旁白）最多 3 句**，超出可汰舊換新。
- `tools/`：`fetch_script.js`／`fetch_war.js`、`parse_scripts.js`、`prep_prompt.js`、`assemble_and_validate.js`、`validate_repo.js`。

工作區可能有舊指南副本；各 bot 設定以倉庫 `main` 為準。

### 2.2 `glossary.json`

- key 為日文原文；value 含 `zh`、`note`、`confirmed`。
- **只新增，不刪舊條目、不覆蓋已確認譯名**；衝突要回報。
- 之後新增優先：專名、活動梗、易歧義稱呼；避免再收純日常泛用短詞。
- 條數（2026-12-17）：371。

### 2.3 `style_anchors.md`

- 以 `## 角色名（日文名）` 分段；`prep_prompt.js` 依標題尾全形括號內日文名篩選。
- **每角（含旁白）最多 3 句**；有更好例句可汰換。型月漢字＋片假名／英文ルビ雙層含義保留；普通平假名讀音括號不收入範例。

### 2.4 譯文 JSON 格式（新劇本：v2.1.3 日文錨點）

**自 2026-12-18 解鎖的新話起**，新劇本採用指南 §5.2 的 v2.1.3 錨點格式，**不再寫第 1–2 句假 metadata**。

翻譯機只輸出極簡 `{id, s, t}`；入庫檔由 `assemble_and_validate.js` 回填：

```json
{
  "1": {
    "s": "",
    "t": "繁中旁白",
    "jp": "日文原文"
  },
  "2": {
    "s": "繁中角色名",
    "t": "繁中台詞",
    "jp": "日文原文",
    "jp_s": "日文原發言者"
  },
  "3": {
    "s": "選項",
    "t": "選項文字",
    "jp": "日文選項原文",
    "is_choice": true
  }
}
```

- `s`：glossary 共識譯名；**旁白留 `""`**（不要寫「系統」）；選項固定 `選項`。
- `t`：繁中；換行 `\n`；不得殘留 ` / `；`[%1]` 保留。
- `jp`：必填（新檔）。
- `jp_s`：非選項且有發言者時填；旁白／選項不填。
- `is_choice`：選項為 `true`；非選項省略。

閱讀器向下相容舊版 `{s,t}`＋metadata。**已上傳的舊檔（含 9416540010／0110／0111）維持不動。**

## 3. 角色與職責

| 角色 | 職責 | 禁止事項 |
|---|---|---|
| **Grok Bot（總控）** | 接收每日檢查；派工；呼叫 `parse_scripts.js`＋`prep_prompt.js` 做摘錄；轉交檔案；以 commit／檔案 SHA 核對上傳；只在需決定譯名時問 KitHang | 不直接聯絡 Muse |
| **FGO劇本翻譯機-1～5** | 依解析節點與摘錄翻譯；遵守濃縮規則；產出極簡 `{id,s,t}` 本機檔 | 不上傳、不改 glossary／anchors、不自行交校對／上傳 |
| **FGO校對術語機** | 預審新詞；輕量校對；補 glossary／anchors（每角≤3、可汰換） | 不自己改譯文檔、不上傳 |
| **FGO上傳機** | 唯一寫入者：劇本、glossary 補丁、anchors 補丁直接寫 `main`（不開 PR） | 不翻譯、不校對、不決定譯名 |
| **MUSE HOOK** | 活動全部完成後由總控通知一次，再轉告 Muse | 進行中不通知 |
| **KitHang** | 專案擁有者；譯名與流程變更 | — |

交接一律經總控：翻譯機 → 總控 → 校對機 → 總控 → 上傳機。

## 4. 每日檢查（routine）

- 排程：`fgo-17-00`，香港時間每天 18:00，2026-12-17 至 12-31。
- 比對 Atlas 新劇本與 `main/scripts/`、指派紀錄。
- **排程不能傳訊給其他 bot**，只把新 scriptId 回報到 KitHang 與 Grok Bot 的對話，由總控派工。

## 5. 每日流程（六步）

### 步驟 1：翻譯前預審（校對機）

抽出發言者與新專名 → add-only glossary 補丁＋本日名詞表；待決譯名標 `confirmed: false` 交 KitHang。

### 步驟 2：寫入 glossary（上傳機）

翻譯開始前寫入 `main/glossary.json`（只新增）。

### 步驟 3：解析與摘錄（總控，0 Token 工具）

1. `node tools/fetch_script.js <scriptId>`（或已有 raw `.txt`）。
2. `node tools/parse_scripts.js <rawDir> <parsedDir>` → 對話節點陣列（含 `id`／`jp`／`jp_s`／`is_choice`）。
3. `node tools/prep_prompt.js <parsedJson> [scriptId]` → 本篇 glossary 命中＋anchors。
   - **若篇中有旁白（空 `jp_s`），`prep_prompt.js` 會一併帶入 `旁白（ナレーション）` 錨點。**
4. 總控把摘錄＋本日名詞表交給翻譯機。

### 步驟 4：平行翻譯（翻譯機-1～5）

- 遵守設定內**濃縮規則**（不再每篇重讀指南全文）。
- 有摘錄以摘錄為準；無摘錄才讀 glossary／anchors 全文。
- 輸出極簡 `{id,s,t}`，與 parsed 節點 id 對齊；旁白 `s=""`。
- 回報 scriptId、句數、本機路徑。

### 步驟 5：組裝、自動檢核、校對

1. 總控跑 `node tools/assemble_and_validate.js <parsed> <minTl> <out>`：
   - 回填 `jp`／`jp_s`／`is_choice`；
   - 以 `glossary[jp_s]` **精確鍵**統一發言者（不會張冠李戴）；
   - **新檔 warning**（不單獨當錯誤）：發言者含假名 `[\u3041-\u3096\u30a1-\u30fa]`（不誤殺 `・`）；譯文含純平假名讀音括號。
2. 校對機看文筆、術語、擬聲、人名、假名發言者、平假名括號（自行判斷是否雙重含義；非則列修正建議，不必再問總控）。
3. 不通過 → 同一部翻譯機回改 → 再校對。

### 步驟 6：上傳與補詞

1. 上傳機寫入 `main/scripts/{scriptId}_zh.json`。
2. 總控以 **commit SHA 或檔案 SHA** 核對（不再整檔逐位元組下載比對）。
3. 校對機補 glossary（只增）與 anchors（每角≤3，可汰換）→ 上傳機寫入。
4. 更新指派紀錄。

### 活動完成

全部公開且全部上傳後，總控通知 MUSE HOOK **一次**。

### 流程圖

```mermaid
flowchart TD
    A["每日 18:00 HKT 排程<br/>比對 Atlas／main／assigned"] -->|新 scriptId| B["總控"]
    B --> C["步驟 1：校對機預審"]
    C --> D["glossary 補丁＋本日名詞表"]
    D -->|待決| K["KitHang"]
    K --> D
    D --> E["步驟 2：上傳機寫 glossary"]
    E --> F["步驟 3：fetch→parse→prep_prompt<br/>（含旁白錨點）"]
    F --> G["步驟 4：翻譯機極簡 {id,s,t}<br/>濃縮規則＋摘錄"]
    G --> H["assemble_and_validate.js<br/>回填錨點＋warning"]
    H --> I["步驟 5：校對機"]
    I -->|不通過| J["同一翻譯機回改"]
    J --> H
    I -->|通過| U["步驟 6：上傳機寫 scripts"]
    U --> V["總控比對 commit／檔案 SHA"]
    I --> P["校對機補 glossary／anchors"]
    P --> W["上傳機寫 glossary／anchors"]
    V --> Z{"活動全部完成？"}
    W --> Z
    Z -->|否| A
    Z -->|是| M["通知 MUSE HOOK 一次"]
```

## 6. 規則彙整

1. 權威來源：倉庫 `main`。
2. 不重複派工。
3. 分工：翻譯／校對內容／上傳寫入分離；交接經總控。
4. glossary 只新增、不刪舊；衝突回報。
5. 專有名詞保留原文（Caster、Avenger、Ruler 等）。
6. 發言者不可留日文假名（`？？？` 除外）；旁白 `s=""`。
7. 讀音括號：型月雙重含義保留；普通平假名讀音由校對機移除建議；**已上傳舊檔不回頭清**。
8. 不把翻譯／校對／上傳中間進度煩 KitHang；只問譯名決策。
9. **新劇本 = v2.1.3 錨點、無假 metadata**；舊檔相容保留。
10. anchors 每角最多 3 句，允許汰換。
11. 上傳核對用 commit／檔案 SHA。

## 7. Token 策略（已更新）

- 翻譯機用每篇摘錄；無摘錄才讀 glossary／anchors 全文。
- **翻譯機不再每篇重讀約 2,700 字指南**；改讀設定內濃縮規則（§1／§4／§5.1／§5.2＋旁白留空）。
- 機械步驟改由 `parse_scripts.js`／`prep_prompt.js`／`assemble_and_validate.js` 執行，節省 Input／Output。
- SHA 用於快取與上傳核對，不能單靠雜湊省略讀取內容。

## 8. 2026-12-17 執行結果（摘要）

| scriptId | 當時格式 | 狀態 |
|---|---|---|
| 9416540010 | 舊 `{s,t}`＋metadata（旁白曾標「系統」） | 已上傳，**不改** |
| 9416540110 | 同上 | 已上傳並回改譯名，**不改格式** |
| 9416540111 | 同上 | 已上傳並回改譯名，**不改格式** |

- glossary 324→371；anchors 當日＋22 句後，已按每角≤3 收斂並清理範例中的普通平假名讀音。
- 決定譯名：ブラックサンターズ＝黑色聖誕老人們；ブラックサンタ＝黑色聖誕老人；ブラッククリスマス＝黑色聖誕。

## 9. 工具管線（現行）

| 工具 | 用途 |
|---|---|
| `fetch_script.js`／`fetch_war.js` | 抓 Atlas raw `.txt` |
| `parse_scripts.js` | 依閱讀器規則解析為節點 |
| `prep_prompt.js` | 按篇篩 glossary／anchors；**含旁白時帶 ナレーション** |
| `assemble_and_validate.js` | 極簡譯文＋節點 → v2.1.3；假名發言者／平假名括號 **warning** |
| `validate_repo.js` | 全庫硬錯誤檢查；上述兩類僅 softWarnings，**不令舊檔失敗** |

`assemble_and_validate.js` 對發言者做 `glossary[node.jp_s]` **精確鍵**查詢後寫回 `s`；原文 `天草さん` 只會對到 `天草さん` 條目，不會改成 `天草四郎`。

## 10. 2026-12-17 拍板紀錄

KitHang 決定：

1. 濃縮規則寫入翻譯機設定，不再每篇重讀指南全文。
2. anchors 每角最多 3 句，允許汰舊換新，並清理普通平假名讀音範例。
3. 自下一話（18 日解鎖）起新劇本改用 v2.1.3；已用 9416540010 既有譯文做 parse→極簡→assemble 試行（**不覆寫 main 上舊檔**）。

雙方同意並已落地／待發佈：

1. 新劇本旁白 `s=""`；舊檔不動。
2. 總控用 parse＋prep；prep 補旁白錨點。
3. 兩條新檔 warning；validate_repo 不因舊檔失敗。
4. 上傳核對改 SHA。
5. 詞庫不刪舊；新詞優先專名／活動梗／易歧義稱呼。

## 11. 給 AG 的後續協作點

1. 試行結果與狀態見 `FGO_Workflow_AG_Status.md`。
2. 若還要在本機／AG 側同步閱讀器或 scratch 工具鏈，請以本倉庫 `tools/` 與本文件為準。
3. 歡迎在不破壞「舊檔相容、warning 不擋舊檔、glossary 不刪」的前提下繼續優化工具。

---

*最後更新：2026-12-17（香港時間）*
