#!/usr/bin/env node
/**
 * Download a single Atlas Academy JP script .txt by scriptId or URL.
 * Usage: node tools/fetch_script.js <scriptIdOrUrl> [outDir]
 */
const fs = require('fs');
const path = require('path');

const input = process.argv[2];
if (!input) {
    console.error('Usage: node tools/fetch_script.js <scriptIdOrUrl> [outDir]');
    process.exit(1);
}

const idMatch = input.match(/(\d{6,12})/);
if (!idMatch) {
    console.error(`Cannot extract scriptId from: ${input}`);
    process.exit(1);
}
const scriptId = idMatch[1];
const outDir = path.resolve(process.argv[3] || path.join('tmp_war', `script_${scriptId}`));
const rawDir = path.join(outDir, 'raw');
const rawPath = path.join(rawDir, `${scriptId}.txt`);
fs.mkdirSync(rawDir, { recursive: true });

(async () => {
    const metaRes = await fetch(`https://api.atlasacademy.io/nice/JP/script/${scriptId}`);
    if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status} fetching script metadata`);
    const meta = await metaRes.json();

    const txtRes = await fetch(meta.script);
    if (!txtRes.ok) throw new Error(`HTTP ${txtRes.status} fetching ${meta.script}`);
    const txt = await txtRes.text();
    fs.writeFileSync(rawPath, txt, 'utf8');

    const firstQuest = (meta.quests && meta.quests[0]) || {};
    console.log(JSON.stringify({
        scriptId,
        warId: firstQuest.warId || null,
        questName: firstQuest.name || null,
        bytes: Buffer.byteLength(txt, 'utf8'),
        rawPath
    }, null, 2));
})().catch(err => {
    console.error('Fetch failed:', err);
    process.exit(1);
});
