# fgo-atlas-tl

《Fate/Grand Order》（Atlas Academy DB）繁體中文雙語劇情翻譯庫與雲端油猴閱讀器。

- **已收錄劇本**：`119` 篇（`12,249` 句），涵蓋序章／主線節選、GUNMA 活動，以及 **War 9205《カルデア南海大決戦！ ～マジムンアイランドに謎の巨人の影を見た～》全 77 篇（7,562 句）**。
- **共識術語庫**：[glossary.json](glossary.json) 共 `324` 筆已確認詞條＋[style_anchors.md](style_anchors.md) 角色口吻錨點庫。

---

## 讀者安裝與使用（Tampermonkey）

1. 在瀏覽器安裝 [Tampermonkey](https://www.tampermonkey.net/)（或 Violentmonkey）。
2. 點擊直接安裝腳本：
   - **[安裝 fgo-bilingual-reader.user.js（v2.1.4）](https://raw.githubusercontent.com/kenwong3614/fgo-atlas-tl/main/fgo-bilingual-reader.user.js)**
3. 開啟 Atlas Academy 任意劇情頁（例如 `https://apps.atlasacademy.io/db/JP/script/9415900110`），右下角面板會自動從 GitHub 拉取譯文並渲染。

### 閱讀器功能亮點（v2.1.4）
- **日文錨點跨語系對齊**：支援 `jp` / `jp_s` / `is_choice` 錨點（跨 JP／NA／CN／TW 語區不位移），並自動向下相容 v2.0 舊檔。
- **三種顯示模式**：雙語對照、純中文（含選項日文隱藏）、純日文，支援網站深色模式（`body.dark-mode` / `[data-bs-theme="dark"]`）。
- **個人化御主名與快取**：自訂 `[%1]` 御主名稱；本地快取採 1 小時 TTL＋`ETag` 背景靜默校驗，雲端更新自動無縫同步且保護尚未上傳的本地注入稿。

---

## 譯者協作流程

> 翻譯前請務必先閱讀 [FGO_Translation_Guide.md](FGO_Translation_Guide.md)，並對齊 [glossary.json](glossary.json) 與 [style_anchors.md](style_anchors.md)。

### 方式 A：單篇網頁工作流（適合零星翻譯）
1. 在 `/db/JP/script/...` 頁面點面板 **「📋 複製原文」**，將含動態提示詞的文本貼給任意 AI 翻譯。
2. 複製 AI 回傳的 JSON（只需含 `s` 與 `t`），點 **「💉 注入翻譯」** 貼上預覽。
3. 若在面板 **「⚙️ 設定」** 填入具備本倉庫 `Contents (Read & Write)` 權限的 Fine-grained PAT，注入後可勾選自動寫入日文錨點並上傳至 GitHub `scripts/`。

### 方式 B：大型活動省 Token CLI 工作流（Node.js，免裝額外套件）
完整方法見 [FGO_Translation_Guide.md §7](FGO_Translation_Guide.md#7-%E5%A4%A7%E5%9E%8B%E6%B4%BB%E5%8B%95%E7%9C%81-token-%E6%89%B9%E6%AC%A1%E7%BF%BB%E8%AD%AF%E6%8C%87%E5%8D%97token-saving-playbook)：

```powershell
# 1. 從 Atlas Academy API 0 Token 下載整場活動原始劇本（例：War 9205）
node tools/fetch_war.js 9205 tmp_war/9205

# 2. 本機解析為與閱讀器 1:1 對齊的純淨對話 JSON，並產出新發言者與ルビ統計
node tools/parse_scripts.js tmp_war/9205/raw tmp_war/9205/parsed --stats tmp_war/9205/stats.json

# 3. 審定新詞條補入 glossary.json 後，替單篇動態裁切迷你詞表＋口吻錨點
node tools/prep_prompt.js tmp_war/9205/parsed/9415900110.json

# 4. 將 AI 極簡輸出（僅含 id, s, t）回填日文錨點並執行 QA 檢驗
node tools/assemble_and_validate.js tmp_war/9205/parsed/9415900110.json min_tl.json scripts/9415900110_zh.json

# 5. 提交前全庫驗證
node tools/validate_repo.js
```

---

## 倉庫結構

| 路徑 | 說明 |
| :--- | :--- |
| [fgo-bilingual-reader.user.js](fgo-bilingual-reader.user.js) | Tampermonkey 雙語雲端閱讀器（v2.1.4） |
| [glossary.json](glossary.json) | 繁中術語庫（Single Source of Truth，324 筆） |
| [style_anchors.md](style_anchors.md) | 各角色口吻與用詞範例錨點庫 |
| [FGO_Translation_Guide.md](FGO_Translation_Guide.md) | 翻譯總規範、Schema 定義與省 Token 指南 |
| [.agents/skills/fgo-script-translator/](.agents/skills/fgo-script-translator/SKILL.md) | Antigravity 工作區技能（自動觸發省 Token 翻譯管線） |
| [tools/](tools/) | 活動／單篇抓檔（`fetch_war.js`、`fetch_script.js`）、解析、動態裁切詞表與 QA CLI |
| [scripts/](scripts/) | 已完成劇本繁中譯文（`<scriptId>_zh.json`） |
