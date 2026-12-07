// ==UserScript==
// @name         Atlas Academy FGO 雙語劇情閱讀器 (Gina Cloud Sync)
// @namespace    https://apps.atlasacademy.io/
// @version      2.1.4
// @description  一鍵提取乾淨原文給任意 AI 翻譯、無損注入雙語並自動寫入日文錨點上傳 GitHub；自動相容 v2.0 舊版譯文且跨語系不位移
// @author       Gina
// @match        https://apps.atlasacademy.io/db/*
// @downloadURL  https://raw.githubusercontent.com/kenwong3614/fgo-atlas-tl/main/fgo-bilingual-reader.user.js
// @updateURL    https://raw.githubusercontent.com/kenwong3614/fgo-atlas-tl/main/fgo-bilingual-reader.user.js
// @connect      api.github.com
// @connect      raw.githubusercontent.com
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // ==================== ★ 倉庫設定 ====================
    const GITHUB_OWNER  = 'kenwong3614';
    const GITHUB_REPO   = 'fgo-atlas-tl';
    const GITHUB_BRANCH = 'main';
    const GITHUB_DIR    = 'scripts';
    // ====================================================

    GM_addStyle(`
        #gina-fgo-panel {
            position: fixed;
            right: 20px;
            bottom: 20px;
            z-index: 99999;
            background: rgba(24, 26, 32, 0.94);
            color: #e8eaed;
            border: 1px solid #3c4043;
            border-radius: 10px;
            padding: 10px 12px;
            font-family: "Microsoft JhengHei", "PingFang TC", sans-serif;
            font-size: 13px;
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
            display: flex;
            flex-direction: column;
            gap: 8px;
            min-width: 225px;
            backdrop-filter: blur(6px);
        }
        #gina-fgo-panel .gina-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: bold;
            color: #8ab4f8;
            font-size: 12px;
            border-bottom: 1px solid #3c4043;
            padding-bottom: 5px;
        }
        #gina-fgo-panel .gina-btn-row {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
        }
        #gina-fgo-panel button {
            flex: 1;
            background: #2d3139;
            color: #f1f3f4;
            border: 1px solid #5f6368;
            border-radius: 6px;
            padding: 6px 8px;
            cursor: pointer;
            font-size: 12px;
            transition: background 0.15s, border-color 0.15s;
            white-space: nowrap;
        }
        #gina-fgo-panel button:hover {
            background: #3c424e;
            border-color: #8ab4f8;
        }
        #gina-fgo-panel button.primary {
            background: #1a73e8;
            border-color: #1a73e8;
            color: #fff;
            font-weight: bold;
        }
        #gina-fgo-panel button.primary:hover {
            background: #1765cc;
        }
        #gina-fgo-panel button.danger {
            color: #f28b82;
            border-color: #5c3a3a;
        }
        #gina-fgo-panel .gina-status {
            font-size: 11px;
            color: #9aa0a6;
            text-align: center;
            word-break: break-word;
        }

        .gina-modal-bg {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.65);
            z-index: 100000;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .gina-modal {
            background: #1e2028;
            color: #e8eaed;
            border: 1px solid #444954;
            border-radius: 12px;
            width: min(680px, 92vw);
            padding: 18px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            box-shadow: 0 10px 35px rgba(0, 0, 0, 0.6);
            font-family: "Microsoft JhengHei", "PingFang TC", sans-serif;
        }
        .gina-modal textarea,
        .gina-modal input[type="password"],
        .gina-modal input[type="text"] {
            width: 100%;
            background: #12141a;
            color: #d2e3fc;
            border: 1px solid #3c4043;
            border-radius: 8px;
            padding: 10px;
            font-family: Consolas, Monaco, monospace;
            font-size: 12px;
            box-sizing: border-box;
        }
        .gina-modal textarea {
            height: 260px;
            resize: vertical;
        }
        .gina-modal .modal-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
        }
        .gina-modal label.checkbox-label {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 12.5px;
            color: #c4c7c5;
            cursor: pointer;
        }

        .gina-fgo-tl {
            margin-top: 6px;
            padding: 6px 10px;
            background: rgba(26, 115, 232, 0.08);
            border-left: 3px solid #1a73e8;
            border-radius: 0 4px 4px 0;
            color: #1a202c;
            font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif;
            font-size: 15px;
            line-height: 1.65;
            white-space: pre-wrap;
        }
        .gina-speaker-zh {
            display: block;
            margin-top: 3px;
            font-size: 12.5px;
            font-weight: bold;
            color: #1a73e8;
        }

        body.dark-mode .gina-fgo-tl,
        [data-bs-theme="dark"] .gina-fgo-tl {
            background: rgba(138, 180, 248, 0.12);
            border-left-color: #8ab4f8;
            color: #f1f3f4;
        }
        body.dark-mode .gina-speaker-zh,
        [data-bs-theme="dark"] .gina-speaker-zh {
            color: #8ab4f8;
        }

        body.gina-mode-zh-only .gina-jp-wrapped {
            display: none !important;
        }
        body.gina-mode-zh-only .gina-fgo-tl {
            margin-top: 0;
            background: transparent;
            border-left: none;
            padding: 2px 0;
        }
        body.gina-mode-jp-only .gina-fgo-tl,
        body.gina-mode-jp-only .gina-speaker-zh {
            display: none !important;
        }
    `);

    const CACHE_VERSION = 1;
    const CACHE_TTL_MS = 60 * 60 * 1000; // 1 小時後背景靜默檢查雲端更新

    let currentUrl = '';
    let currentScriptId = null;
    let displayMode = 'bilingual';
    let panelEl = null;
    let loadSeq = 0;
    let retryTimerId = null;

    // 補齊英／繁／簡／日／韓系統演出標籤
    const SKIP_SPEAKERS = /^(BGM|SE|SFX|Sound\s*Effect|Background|BG|Figure|Chara|Character|Picture|Image|Movie|Video|Voice|Label|Scene|Camera|Effect|Play|Format|Fade|Flash|Wait|Jump|Branch|Title|音效|背景|立繪|立绘|圖片|图片|影片|標籤|标签|語音|语音|場景|场景|鏡頭|镜头|特效|播放|標題|标题|立ち絵|効果音|音声|ラベル|画像|動画|演出|カメラ|背景切替|효과음|배경|스탠딩|음성|라벨)$/i;

    const CHOICE_SPEAKER_REGEX = /^(選項|选项|Choices?|Decision|選択肢|선택지)$/i;

    function isRepoConfigured() {
        return GITHUB_OWNER && GITHUB_REPO && !GITHUB_OWNER.includes('你的') && !GITHUB_REPO.includes('你的');
    }

    function getScriptIdFromUrl() {
        const match = location.pathname.match(/\/script\/([^/]+)/);
        return match ? match[1] : null;
    }

    function isJpRegion() {
        return /^\/db\/JP(\/|$)/i.test(location.pathname);
    }

    function cancelRetryTimer() {
        if (retryTimerId !== null) {
            clearTimeout(retryTimerId);
            retryTimerId = null;
        }
    }

    function cancelPendingLoad() {
        cancelRetryTimer();
        loadSeq++;
        return loadSeq;
    }

    function extractResponseHeader(headersStr, name) {
        if (!headersStr) return null;
        const regex = new RegExp(`^${name}:\\s*(.+)$`, 'im');
        const match = headersStr.match(regex);
        return match ? match[1].trim() : null;
    }

    function readCacheEntry(scriptId) {
        if (!scriptId) return null;
        const raw = GM_getValue(`fgo_tl_${scriptId}`, null);
        if (!raw) return null;
        try {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            if (parsed.__gina_cache_v === CACHE_VERSION && parsed.data && typeof parsed.data === 'object') {
                return {
                    data: parsed.data,
                    savedAt: Number(parsed.savedAt) || 0,
                    etag: parsed.etag || null,
                    source: parsed.source || 'cloud'
                };
            }
            // 相容 v2.1.2 舊版純譯文快取（savedAt=0 觸發背景校驗並自動升級封裝）
            return {
                data: parsed,
                savedAt: 0,
                etag: null,
                source: 'legacy'
            };
        } catch (_) {
            return null;
        }
    }

    function saveCacheEntry(scriptId, tlMap, { etag = null, source = 'cloud', savedAt = Date.now() } = {}) {
        if (!scriptId || !tlMap || typeof tlMap !== 'object') return;
        const payload = {
            __gina_cache_v: CACHE_VERSION,
            savedAt,
            etag,
            source,
            data: tlMap
        };
        GM_setValue(`fgo_tl_${scriptId}`, JSON.stringify(payload));
    }

    function utf8ToBase64(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        return btoa(binary);
    }

    function gmFetch(options) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                ...options,
                onload: res => resolve(res),
                onerror: err => reject(err),
                ontimeout: () => reject(new Error('請求逾時'))
            });
        });
    }

    function normalizeText(str) {
        return (str || '').replace(/[\s\u3000\u00a0]+/g, '').trim();
    }

    function normalizeJpKey(isChoice, speaker, text) {
        const prefix = isChoice ? '__CHOICE__' : normalizeText(speaker);
        return `${prefix}::${normalizeText(text)}`;
    }

    // 判斷是否為 v2.0 舊檔開頭誤抓的資訊列（檔案大小／閱讀時間／上下話導覽）
    function isLegacyMetaEntry(entry) {
        if (!entry) return false;
        const s = typeof entry === 'object' ? (entry.s || entry.speaker || '') : '';
        const t = typeof entry === 'string' ? entry : (entry.t || entry.text || '');
        const combined = `${s} ${t}`.trim();
        if (!combined) return false;

        if (/(\bKiB\b|\bMiB\b|\bBytes?\b|閱讀時間|阅读时间|min\s*read)/i.test(combined)) {
            return true;
        }
        if (combined.length <= 100 && (
            /\b\d{9,10}\b/.test(combined) ||
            /(不適用|不适用|第一個劇情|第一个剧情|最後一個劇情|最后一个剧情|Not\s*Applicable|First\s*script|Last\s*script)/i.test(combined)
        )) {
            return true;
        }
        return false;
    }

    function detectLegacyOffset(tlMap) {
        let offset = 0;
        for (let i = 1; i <= 5; i++) {
            if (isLegacyMetaEntry(tlMap[String(i)])) {
                offset++;
            } else {
                break;
            }
        }
        return offset;
    }

    function extractCleanText(el, stripNestedLists = false) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('.gina-fgo-tl, .gina-speaker-zh, button, audio, video, canvas, img, script, style').forEach(n => n.remove());
        if (stripNestedLists) {
            clone.querySelectorAll('ul, ol, table').forEach(n => n.remove());
        }
        clone.querySelectorAll('a, span').forEach(n => {
            const t = n.textContent.trim();
            if (/^\[(?:背景|立繪|立绘|立ち絵|圖片|图片|画像|音效|効果音|語音|音声|Background|BG|Figure|Chara|Character|Picture|Image|Movie|SFX|SE|BGM|Voice|Spoiler|劇透|剧透|ネタバレ).*\]$/i.test(t)) {
                n.remove();
            }
        });
        clone.querySelectorAll('ruby').forEach(ruby => {
            const rt = ruby.querySelector('rt');
            if (rt) {
                const rtText = rt.textContent.trim();
                rt.remove();
                ruby.querySelectorAll('rp').forEach(rp => rp.remove());
                const baseText = ruby.textContent.trim();
                ruby.replaceWith(document.createTextNode(rtText ? `${baseText}(${rtText})` : baseText));
            }
        });
        clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));

        return clone.textContent
            .replace(/\u00a0/g, ' ')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    // 僅選取真正的劇情主表，排除頁面上方的資訊表與上下話導覽表
    function getScriptTables() {
        const allTables = Array.from(document.querySelectorAll('table'));
        const topTables = allTables.filter(t => !t.parentElement.closest('table'));
        if (topTables.length <= 1) return topTables;

        const scriptTables = topTables.filter(table => {
            const headText = (table.querySelector('thead')?.textContent || '').trim();
            if (/(Speaker|Text|角色|說話者|發言者|話者|台詞|台词|對話|对话|文本|內容|内容|テキスト|セリフ|화자|대사)/i.test(headText)) {
                return true;
            }
            const rows = table.querySelectorAll(':scope > tbody > tr');
            if (rows.length === 0) return false;

            const sampleText = table.textContent.slice(0, 350);
            if (rows.length <= 6 && /(\bKiB\b|\bMiB\b|\bBytes?\b|閱讀時間|阅读时间|min\s*read|不適用|不适用|Not\s*Applicable|Previous|Next)/i.test(sampleText)) {
                return false;
            }
            return rows.length > 6;
        });

        return scriptTables.length > 0 ? scriptTables : [topTables[topTables.length - 1]];
    }

    function scanDialogueNodes() {
        const items = [];
        let seq = 1;
        const tables = getScriptTables();

        tables.forEach(table => {
            const rows = table.querySelectorAll(':scope > tbody > tr');
            rows.forEach(tr => {
                const tds = tr.querySelectorAll(':scope > td');
                if (tds.length < 2) return;

                const td0 = tds[0];
                const td1 = tds[1];
                const speakerText = extractCleanText(td0);
                if (SKIP_SPEAKERS.test(speakerText)) return;

                // 只抓取第一層選項 <li>，避免把巢狀分支子清單重複計數
                const directLis = Array.from(td1.querySelectorAll('ul > li')).filter(li => {
                    const parentLi = li.parentElement.closest('li');
                    return !parentLi || !td1.contains(parentLi);
                });

                if (directLis.length > 0) {
                    directLis.forEach(li => {
                        const text = extractCleanText(li, true);
                        if (!text) return;
                        items.push({
                            id: String(seq++),
                            speaker: CHOICE_SPEAKER_REGEX.test(speakerText) || !speakerText ? '選項' : speakerText,
                            text,
                            speakerEl: null,
                            textEl: li,
                            isChoice: true
                        });
                    });
                    return;
                }

                if (td1.querySelector('table')) return;

                const text = extractCleanText(td1, false);
                if (!text) return;
                items.push({
                    id: String(seq++),
                    speaker: speakerText,
                    text,
                    speakerEl: td0,
                    textEl: td1,
                    isChoice: false
                });
            });
        });
        return items;
    }

    function clearInjectedDOM() {
        document.querySelectorAll('.gina-fgo-tl, .gina-speaker-zh').forEach(el => el.remove());
        document.querySelectorAll('span[data-gina-wrap="1"]').forEach(span => {
            while (span.firstChild) {
                span.parentNode.insertBefore(span.firstChild, span);
            }
            span.remove();
        });
        document.querySelectorAll('.gina-jp-wrapped').forEach(el => el.classList.remove('gina-jp-wrapped'));
    }

    function hasJpAnchors(tlMap) {
        if (!tlMap || typeof tlMap !== 'object') return false;
        return Object.values(tlMap).some(e => e && typeof e === 'object' && e.jp);
    }

    // 注入／上傳前，僅在 /JP/ 語區自動替每句譯文補上日文原文錨點（並自動清掉舊格式開頭資訊列）
    function enrichWithJpAnchors(tlMap) {
        if (hasJpAnchors(tlMap)) return tlMap;
        if (!isJpRegion()) return tlMap;

        const nodes = scanDialogueNodes();
        const offset = detectLegacyOffset(tlMap);
        const enriched = {};

        nodes.forEach(node => {
            const sourceKey = String(Number(node.id) + offset);
            const raw = tlMap[sourceKey];
            if (!raw) return;
            const entry = typeof raw === 'string' ? { s: '', t: raw } : { ...raw };
            entry.jp = node.text;
            if (node.isChoice) {
                entry.is_choice = true;
            } else if (node.speaker) {
                entry.jp_s = node.speaker;
            }
            enriched[node.id] = entry;
        });

        return Object.keys(enriched).length > 0 ? enriched : tlMap;
    }

    function popUnused(map, key) {
        const list = map.get(key);
        if (!list) return null;
        while (list.length > 0) {
            const rec = list.shift();
            if (!rec.used) {
                rec.used = true;
                return rec.entry;
            }
        }
        return null;
    }

    function applyTranslation(tlMap, saveToCache = true, sourceLabel = '', targetScriptId = currentScriptId, cacheOptions = {}) {
        if (!tlMap || typeof tlMap !== 'object') return 0;
        if (targetScriptId && targetScriptId !== currentScriptId) return 0;

        clearInjectedDOM();
        const nodes = scanDialogueNodes();
        let appliedCount = 0;

        const anchored = hasJpAnchors(tlMap);
        const legacyOffset = anchored ? 0 : detectLegacyOffset(tlMap);
        const masterName = GM_getValue('fgo_master_name', '藤丸立香');
        const exactBuckets = new Map();
        const textBuckets = new Map();

        if (anchored) {
            Object.keys(tlMap)
                .sort((a, b) => Number(a) - Number(b))
                .forEach(k => {
                    const raw = tlMap[k];
                    if (!raw || typeof raw !== 'object' || !raw.jp) return;
                    const rec = { entry: raw, used: false };

                    const exactKey = normalizeJpKey(!!raw.is_choice, raw.jp_s || '', raw.jp);
                    if (!exactBuckets.has(exactKey)) exactBuckets.set(exactKey, []);
                    exactBuckets.get(exactKey).push(rec);

                    const normText = normalizeText(raw.jp);
                    if (normText.length >= 4) {
                        if (!textBuckets.has(normText)) textBuckets.set(normText, []);
                        textBuckets.get(normText).push(rec);
                    }
                });
        }

        nodes.forEach(item => {
            let entry = null;
            if (anchored) {
                const exactKey = normalizeJpKey(item.isChoice, item.speaker, item.text);
                entry = popUnused(exactBuckets, exactKey);
                if (!entry) {
                    const normText = normalizeText(item.text);
                    if (normText.length >= 4) {
                        entry = popUnused(textBuckets, normText);
                    }
                }
            } else {
                const targetKey = String(Number(item.id) + legacyOffset);
                entry = tlMap[targetKey];
            }

            if (!entry) return;

            let zhText = typeof entry === 'string' ? entry : (entry.t || entry.text || '');
            zhText = zhText.replace(/\[%1\]/g, masterName);
            const zhSpeaker = typeof entry === 'object' ? (entry.s || entry.speaker || '') : '';
            if (!zhText) return;

            Array.from(item.textEl.childNodes).forEach(node => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.classList.contains('gina-fgo-tl')) return;
                    if (item.isChoice && (node.matches('ul, ol, table') || node.querySelector('ul, ol, table'))) {
                        return;
                    }
                    node.classList.add('gina-jp-wrapped');
                } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                    const span = document.createElement('span');
                    span.className = 'gina-jp-wrapped';
                    span.dataset.ginaWrap = '1';
                    node.parentNode.insertBefore(span, node);
                    span.appendChild(node);
                }
            });

            const tlDiv = document.createElement('div');
            tlDiv.className = 'gina-fgo-tl';
            tlDiv.textContent = zhText;

            if (item.isChoice) {
                const nested = item.textEl.querySelector(':scope > ul, :scope > ol, :scope > table');
                if (nested) item.textEl.insertBefore(tlDiv, nested);
                else item.textEl.appendChild(tlDiv);
            } else {
                item.textEl.appendChild(tlDiv);
            }

            if (zhSpeaker && item.speakerEl) {
                const spSpan = document.createElement('span');
                spSpan.className = 'gina-speaker-zh';
                spSpan.textContent = zhSpeaker;
                item.speakerEl.appendChild(spSpan);
            }
            appliedCount++;
        });

        if (saveToCache && targetScriptId && appliedCount > 0) {
            saveCacheEntry(targetScriptId, tlMap, cacheOptions);
        }

        const modeTag = anchored
            ? '錨點對齊'
            : (legacyOffset > 0 ? `舊檔相容 +${legacyOffset}` : '舊版行號');
        const suffix = sourceLabel ? `（${sourceLabel}・${modeTag}）` : `（${modeTag}）`;
        updateStatus(`已渲染 ${appliedCount}/${nodes.length} 句${suffix}`);
        return appliedCount;
    }

    function normalizeTranslationMap(parsed) {
        if (Array.isArray(parsed)) {
            const map = {};
            parsed.forEach(item => {
                if (item && item.id != null) map[String(item.id)] = item;
            });
            if (Object.keys(map).length === 0) {
                throw new Error('JSON 陣列中沒有有效的 id 欄位');
            }
            return map;
        }
        if (parsed && typeof parsed === 'object') {
            return parsed;
        }
        throw new Error('JSON 根節點必須是物件或陣列');
    }

    function parseTranslationInput(rawText) {
        const trimmed = (rawText || '').trim();
        if (!trimmed) throw new Error('輸入內容為空');

        const blockRegex = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n?([\s\S]*?)```/g;
        const candidates = [];
        let lastBlockError = null;
        let match;

        while ((match = blockRegex.exec(trimmed)) !== null) {
            const lang = (match[1] || '').toLowerCase();
            const body = (match[2] || '').trim();
            if (!body) continue;
            try {
                const map = normalizeTranslationMap(JSON.parse(body));
                const keys = Object.keys(map);
                candidates.push({
                    map,
                    hasNumericKey: keys.some(k => /^\d+$/.test(k)),
                    isJsonLang: lang === 'json' || lang === 'jsonc',
                    size: keys.length
                });
            } catch (err) {
                lastBlockError = err;
            }
        }

        if (candidates.length > 0) {
            candidates.sort((a, b) => {
                if (a.hasNumericKey !== b.hasNumericKey) return a.hasNumericKey ? -1 : 1;
                if (a.size !== b.size) return b.size - a.size;
                if (a.isJsonLang !== b.isJsonLang) return a.isJsonLang ? -1 : 1;
                return 0;
            });
            return candidates[0].map;
        }

        try {
            return normalizeTranslationMap(JSON.parse(trimmed));
        } catch (directErr) {
            const firstBrace = trimmed.indexOf('{');
            const lastBrace = trimmed.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace > firstBrace) {
                try {
                    return normalizeTranslationMap(JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)));
                } catch (_) {}
            }
            const firstBracket = trimmed.indexOf('[');
            const lastBracket = trimmed.lastIndexOf(']');
            if (firstBracket !== -1 && lastBracket > firstBracket) {
                try {
                    return normalizeTranslationMap(JSON.parse(trimmed.slice(firstBracket, lastBracket + 1)));
                } catch (_) {}
            }
            throw lastBlockError || directErr;
        }
    }

    async function fetchFromGitHub(scriptId, ifNoneMatch = null) {
        if (!isRepoConfigured()) return { status: 'error', error: 'repo_not_configured' };

        const filePath = `${GITHUB_DIR}/${scriptId}_zh.json`;
        const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${filePath}?t=${Date.now()}`;
        const headers = {};
        if (ifNoneMatch) {
            headers['If-None-Match'] = ifNoneMatch;
        }

        try {
            const res = await gmFetch({ method: 'GET', url: rawUrl, headers, timeout: 8000 });
            const etag = extractResponseHeader(res.responseHeaders, 'etag');
            if (res.status === 304) {
                return { status: 'not_modified', etag: etag || ifNoneMatch };
            }
            if (res.status === 200 && res.responseText) {
                return { status: 'ok', data: JSON.parse(res.responseText), etag };
            }
            if (res.status === 404) {
                return { status: 'not_found' };
            }
            return { status: 'error', error: `HTTP ${res.status}` };
        } catch (e) {
            console.error('[Gina FGO] 雲端拉取失敗:', e);
            return { status: 'error', error: e };
        }
    }

    async function uploadToGitHub(scriptId, tlMap) {
        if (!isRepoConfigured()) {
            throw new Error('請先在腳本頂部填寫 GITHUB_OWNER 與 GITHUB_REPO');
        }
        const token = GM_getValue('gina_gh_token', '').trim();
        if (!token) {
            throw new Error('尚未設定 GitHub Token（請點面板「⚙️ 設定」）');
        }

        const filePath = `${GITHUB_DIR}/${scriptId}_zh.json`;
        const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`;
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'Content-Type': 'application/json'
        };

        let existingSha = null;
        const checkRes = await gmFetch({
            method: 'GET',
            url: `${apiUrl}?ref=${GITHUB_BRANCH}`,
            headers
        });

        if (checkRes.status === 200) {
            const data = JSON.parse(checkRes.responseText);
            existingSha = data.sha;
        } else if (checkRes.status !== 404) {
            throw new Error(`檢查雲端檔案失敗 (HTTP ${checkRes.status})`);
        }

        const jsonString = JSON.stringify(tlMap, null, 2);
        const bodyObj = {
            message: `${existingSha ? 'Update' : 'Add'} FGO script translation: ${scriptId}_zh.json`,
            content: utf8ToBase64(jsonString),
            branch: GITHUB_BRANCH
        };
        if (existingSha) bodyObj.sha = existingSha;

        const putRes = await gmFetch({
            method: 'PUT',
            url: apiUrl,
            headers,
            data: JSON.stringify(bodyObj)
        });

        if (putRes.status === 200 || putRes.status === 201) {
            return true;
        } else {
            let msg = `HTTP ${putRes.status}`;
            try { msg += ` - ${JSON.parse(putRes.responseText).message}`; } catch (_) {}
            throw new Error(`上傳失敗：${msg}`);
        }
    }

    function updateStatus(msg) {
        const el = document.querySelector('#gina-fgo-panel .gina-status');
        if (el) el.textContent = msg;
    }

    function syncModeButtonText() {
        const btn = document.getElementById('gina-btn-mode');
        if (!btn) return;
        if (displayMode === 'zh-only') btn.textContent = '模式：純中文';
        else if (displayMode === 'jp-only') btn.textContent = '模式：純日文';
        else btn.textContent = '模式：雙語';
    }

    function cycleDisplayMode() {
        document.body.classList.remove('gina-mode-zh-only', 'gina-mode-jp-only');
        if (displayMode === 'bilingual') {
            displayMode = 'zh-only';
            document.body.classList.add('gina-mode-zh-only');
        } else if (displayMode === 'zh-only') {
            displayMode = 'jp-only';
            document.body.classList.add('gina-mode-jp-only');
        } else {
            displayMode = 'bilingual';
        }
        syncModeButtonText();
    }

    function copyScriptForAI() {
        const nodes = scanDialogueNodes();
        if (nodes.length === 0) {
            updateStatus('找不到對話，請等頁面載入完成');
            return;
        }
        const payload = nodes.map(n => {
            const sp = n.speaker ? `[${n.speaker}] ` : '';
            return `${n.id}|${sp}${n.text.replace(/\n/g, '\\n')}`;
        }).join('\n');

        const promptText =
`你現在是精通《Fate/Grand Order》（FGO）與 TYPE-MOON 世界觀的日文→繁體中文翻譯與本地化專家。請將以下 Atlas Academy FGO 劇情腳本（ID: ${currentScriptId}）翻譯為繁體中文。

【翻譯準則】：
1. 術語對齊：人名與專有名詞採用中文圈通用譯名（如：藤丸立香、瑪修、戈爾德魯夫、迦勒底、從者、御主、寶具、靈子轉移、虛數潛航、抑止力、異聞帶、特異點）。
2. 語氣還原：依角色身分切換中文口吻（古風武將、神靈王者、貴族官腔、現代年輕人吐槽等），嚴禁生硬機翻腔；完整保留「……」「——」等停頓與斷句節奏。
3. 特殊標記：遇「漢字(片假名)」雙關或注音時保留雙層含義；遇「？？？」「[%1]」等未知代稱或御主名佔位符請原樣保留，切勿自行劇透或刪除。
4. 換行規則：原文中的 \\n 代表換行，譯文請使用 \\n 換行，嚴禁使用「 / 」作為換行符。

【輸出格式要求】：
1. 若文本含 3 個以上關鍵專有名詞或雙關造詞，先在開頭附上簡短【專用詞庫對照表】（日文｜繁中｜備註）。
2. 正文請嚴格輸出「單一個」合法 JSON 程式碼塊，Key 為原行號，只需輸出 "s" 與 "t"（在 /JP/ 頁面注入時腳本會自動補齊日文錨點，無須重複輸出原文）：
   {"行號": {"s": "繁中角色名", "t": "繁中台詞"}}
   （無角色名則 "s" 留空字串 ""；選項的 "s" 填 "選項"）。
3. 切勿遺漏、新增或合併任何行號；台詞內的半形雙引號請正確跳脫或改用全形「」。

--- 原文開始 ---
${payload}`;

        GM_setClipboard(promptText, 'text');
        updateStatus(`已複製 ${nodes.length} 句（通用翻譯指令）`);
    }

    function openInjectModal() {
        if (document.getElementById('gina-inject-modal')) return;
        const targetScriptId = currentScriptId;
        if (!targetScriptId) return;
        const hasToken = !!GM_getValue('gina_gh_token', '').trim();
        const canUpload = hasToken && isRepoConfigured();

        const bg = document.createElement('div');
        bg.id = 'gina-inject-modal';
        bg.className = 'gina-modal-bg';
        bg.innerHTML = `
            <div class="gina-modal">
                <div style="font-weight:bold; color:#8ab4f8; font-size:15px;">💉 注入繁中翻譯（<span id="gina-inject-script-id"></span>_zh.json）</div>
                <textarea id="gina-json-input" placeholder='直接 Ctrl+V 貼上 JSON 程式碼塊（貼整段回覆也會自動抓取 JSON；在 /JP/ 語區會自動寫入日文錨點）...'></textarea>
                <div class="modal-actions">
                    <label class="checkbox-label">
                        <input type="checkbox" id="gina-auto-upload" ${canUpload ? 'checked' : ''} ${!canUpload ? 'disabled' : ''}>
                        <span>${canUpload ? '注入後自動上傳至 GitHub' : '自動上傳未啟用（需設定倉庫與 Token）'}</span>
                    </label>
                    <div style="display:flex; gap:8px;">
                        <button id="gina-modal-cancel">取消</button>
                        <button id="gina-modal-apply" class="primary">確認注入</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(bg);
        document.getElementById('gina-inject-script-id').textContent = targetScriptId;

        const textarea = document.getElementById('gina-json-input');
        textarea.focus();
        document.getElementById('gina-modal-cancel').onclick = () => bg.remove();
        bg.onclick = (e) => { if (e.target === bg) bg.remove(); };

        document.getElementById('gina-modal-apply').onclick = async () => {
            if (targetScriptId !== currentScriptId) {
                alert('頁面已切換至其他章節，請重新開啟注入視窗！');
                bg.remove();
                return;
            }

            let tlMap;
            try {
                tlMap = parseTranslationInput(textarea.value);
            } catch (err) {
                alert('JSON 解析失敗：\n' + err.message);
                return;
            }

            cancelPendingLoad();
            const enrichedMap = enrichWithJpAnchors(tlMap);

            const count = applyTranslation(enrichedMap, true, '本地注入', targetScriptId, { source: 'local' });
            if (count === 0) {
                alert('解析成功，但沒有匹配到任何行號，請確認是否貼錯章節！');
                return;
            }

            const shouldUpload = document.getElementById('gina-auto-upload').checked;
            bg.remove();

            if (shouldUpload) {
                updateStatus('⏳ 正在上傳至 GitHub...');
                try {
                    await uploadToGitHub(targetScriptId, enrichedMap);
                    saveCacheEntry(targetScriptId, enrichedMap, { source: 'cloud' });
                    if (targetScriptId === currentScriptId) {
                        const anchorNote = hasJpAnchors(enrichedMap) ? '含日文錨點' : '未含日文錨點';
                        updateStatus(`☁️ 已渲染 ${count} 句（${anchorNote}）並同步至 GitHub！`);
                    }
                } catch (err) {
                    if (targetScriptId === currentScriptId) {
                        updateStatus('⚠️ 渲染成功，但上傳失敗');
                    }
                    alert(err.message);
                }
            }
        };
    }

    function openMasterNameModal() {
        if (document.getElementById('gina-master-modal')) return;
        const current = GM_getValue('fgo_master_name', '藤丸立香');

        const bg = document.createElement('div');
        bg.id = 'gina-master-modal';
        bg.className = 'gina-modal-bg';
        bg.innerHTML = `
            <div class="gina-modal" style="width: min(420px, 92vw);">
                <div style="font-weight:bold; color:#8ab4f8; font-size:15px;">👤 設定御主名稱</div>
                <div style="font-size:12px; color:#9aa0a6;">所有 [%1] 都會被替換成這個名字（預設：藤丸立香）</div>
                <input type="text" id="gina-master-input" style="padding:8px; font-size:14px;">
                <div class="modal-actions" style="justify-content:flex-end;">
                    <button id="gina-master-cancel">取消</button>
                    <button id="gina-master-save" class="primary">儲存並重新渲染</button>
                </div>
            </div>
        `;
        document.body.appendChild(bg);

        const input = document.getElementById('gina-master-input');
        input.value = current;
        input.focus();
        input.select();

        document.getElementById('gina-master-cancel').onclick = () => bg.remove();
        bg.onclick = (e) => { if (e.target === bg) bg.remove(); };

        document.getElementById('gina-master-save').onclick = () => {
            const name = input.value.trim() || '藤丸立香';
            GM_setValue('fgo_master_name', name);
            updateStatus('御主名已設為：' + name);
            bg.remove();
            scheduleLoad(200);
        };
    }

    function openSettingsModal() {
        if (document.getElementById('gina-settings-modal')) return;
        const savedToken = GM_getValue('gina_gh_token', '');

        const bg = document.createElement('div');
        bg.id = 'gina-settings-modal';
        bg.className = 'gina-modal-bg';
        bg.innerHTML = `
            <div class="gina-modal" style="width: min(480px, 92vw);">
                <div style="font-weight:bold; color:#8ab4f8; font-size:15px;">⚙️ GitHub 雲端上傳設定（僅譯者需填寫）</div>
                <div style="font-size:12px; color:#9aa0a6; line-height:1.5;">
                    目標倉庫：<b>${GITHUB_OWNER}/${GITHUB_REPO}</b> (${GITHUB_BRANCH}/${GITHUB_DIR}/)<br>
                    一般讀者免填 Token 即可自動下載翻譯；譯者請貼入具備該倉庫 <b>Contents (Read & Write)</b> 權限的 Fine-grained PAT（僅儲存在你本機油猴中）。
                </div>
                <input type="password" id="gina-token-input" placeholder="貼上 github_pat_...（留空代表清除）">
                <div class="modal-actions" style="justify-content:flex-end;">
                    <button id="gina-set-cancel">取消</button>
                    <button id="gina-set-save" class="primary">儲存 Token</button>
                </div>
            </div>
        `;
        document.body.appendChild(bg);

        const tokenInput = document.getElementById('gina-token-input');
        tokenInput.value = savedToken;

        document.getElementById('gina-set-cancel').onclick = () => bg.remove();
        bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
        document.getElementById('gina-set-save').onclick = () => {
            const val = tokenInput.value.trim();
            GM_setValue('gina_gh_token', val);
            updateStatus(val ? '🔑 已儲存本機 Token' : '已清除 Token');
            bg.remove();
        };
    }

    async function forceSyncCloud() {
        const expectedScriptId = currentScriptId;
        if (!expectedScriptId) return;
        if (!isRepoConfigured()) {
            updateStatus('尚未設定 GitHub 倉庫');
            return;
        }
        const seq = cancelPendingLoad();
        updateStatus('☁️ 正在檢查 GitHub 最新譯文...');
        const res = await fetchFromGitHub(expectedScriptId);
        if (seq !== loadSeq || expectedScriptId !== currentScriptId) return;

        if (res.status === 'ok' && res.data) {
            applyTranslation(res.data, true, '雲端同步', expectedScriptId, { etag: res.etag, source: 'cloud' });
        } else if (res.status === 'not_found') {
            updateStatus('雲端尚無本章節翻譯');
        } else {
            updateStatus('⚠️ 雲端同步失敗，請稍後再試');
        }
    }

    function clearCache() {
        if (!currentScriptId) return;
        cancelPendingLoad();
        GM_deleteValue(`fgo_tl_${currentScriptId}`);
        clearInjectedDOM();
        updateStatus('已清除本章節本地快取');
    }

    function createPanel() {
        if (panelEl) return;
        panelEl = document.createElement('div');
        panelEl.id = 'gina-fgo-panel';
        panelEl.innerHTML = `
            <div class="gina-header">
                <span>✦ FGO 雙語雲端閱讀器</span>
                <span id="gina-script-badge" style="color:#9aa0a6; font-weight:normal;"></span>
            </div>
            <div class="gina-btn-row">
                <button id="gina-btn-copy" class="primary">📋 複製原文</button>
                <button id="gina-btn-inject" class="primary">💉 注入翻譯</button>
            </div>
            <div class="gina-btn-row">
                <button id="gina-btn-mode">模式：雙語</button>
                <button id="gina-btn-sync">☁️ 同步雲端</button>
            </div>
            <div class="gina-btn-row">
                <button id="gina-btn-master">👤 御主名</button>
                <button id="gina-btn-settings">⚙️ 設定</button>
                <button id="gina-btn-clear" class="danger">🗑️ 清快取</button>
            </div>
            <div class="gina-status">就緒</div>
        `;
        document.body.appendChild(panelEl);

        document.getElementById('gina-btn-copy').onclick = copyScriptForAI;
        document.getElementById('gina-btn-inject').onclick = openInjectModal;
        document.getElementById('gina-btn-mode').onclick = cycleDisplayMode;
        document.getElementById('gina-btn-sync').onclick = forceSyncCloud;
        document.getElementById('gina-btn-master').onclick = openMasterNameModal;
        document.getElementById('gina-btn-settings').onclick = openSettingsModal;
        document.getElementById('gina-btn-clear').onclick = clearCache;
        syncModeButtonText();
    }

    function removePanel() {
        if (panelEl) {
            panelEl.remove();
            panelEl = null;
        }
    }

    async function revalidateCacheInBackground(expectedScriptId, seq, cachedEntry) {
        if (!isRepoConfigured() || cachedEntry.source === 'local') return;
        const res = await fetchFromGitHub(expectedScriptId, cachedEntry.etag);
        if (seq !== loadSeq || expectedScriptId !== currentScriptId) return;

        if (res.status === 'not_modified') {
            saveCacheEntry(expectedScriptId, cachedEntry.data, {
                etag: res.etag || cachedEntry.etag,
                source: 'cloud'
            });
            return;
        }

        if (res.status === 'ok' && res.data) {
            const changed = JSON.stringify(res.data) !== JSON.stringify(cachedEntry.data);

            if (changed) {
                applyTranslation(res.data, true, '雲端已更新', expectedScriptId, {
                    etag: res.etag,
                    source: 'cloud'
                });
            } else {
                saveCacheEntry(expectedScriptId, res.data, {
                    etag: res.etag || cachedEntry.etag,
                    source: 'cloud'
                });
            }
        }
    }

    async function loadScriptTranslation(retry = 0, seq = loadSeq, expectedScriptId = currentScriptId) {
        if (seq !== loadSeq || !expectedScriptId || expectedScriptId !== currentScriptId) return;

        const nodes = scanDialogueNodes();
        if (nodes.length === 0) {
            if (retry < 15) {
                retryTimerId = setTimeout(() => {
                    retryTimerId = null;
                    loadScriptTranslation(retry + 1, seq, expectedScriptId);
                }, 400);
            } else {
                updateStatus('未偵測到對話內容');
            }
            return;
        }

        const cachedEntry = readCacheEntry(expectedScriptId);
        if (cachedEntry) {
            const applied = applyTranslation(cachedEntry.data, false, '本地快取', expectedScriptId);
            if (applied > 0) {
                const isStale = Date.now() - cachedEntry.savedAt >= CACHE_TTL_MS;
                if (isStale) {
                    revalidateCacheInBackground(expectedScriptId, seq, cachedEntry);
                }
                return;
            }
        }

        if (isRepoConfigured()) {
            updateStatus('☁️ 檢查 GitHub 雲端翻譯...');
            const res = await fetchFromGitHub(expectedScriptId);
            if (seq !== loadSeq || expectedScriptId !== currentScriptId) return;

            if (res.status === 'ok' && res.data) {
                applyTranslation(res.data, true, '雲端自動載入', expectedScriptId, {
                    etag: res.etag,
                    source: 'cloud'
                });
            } else if (res.status === 'not_found') {
                updateStatus('尚無雲端翻譯（可複製原文開翻）');
            } else {
                updateStatus('⚠️ 雲端載入失敗（可重試同步）');
            }
        } else {
            updateStatus('就緒（尚未綁定 GitHub 倉庫）');
        }
    }

    function scheduleLoad(delayMs = 500) {
        const expectedScriptId = currentScriptId;
        const seq = cancelPendingLoad();
        if (!expectedScriptId) return;
        retryTimerId = setTimeout(() => {
            retryTimerId = null;
            loadScriptTranslation(0, seq, expectedScriptId);
        }, delayMs);
    }

    function checkRoute() {
        if (location.href === currentUrl) return;
        currentUrl = location.href;
        currentScriptId = getScriptIdFromUrl();
        cancelPendingLoad();

        if (currentScriptId) {
            createPanel();
            const badge = document.getElementById('gina-script-badge');
            if (badge) badge.textContent = currentScriptId;
            scheduleLoad(500);
        } else {
            removePanel();
        }
    }

    setInterval(checkRoute, 600);
    checkRoute();
})();
