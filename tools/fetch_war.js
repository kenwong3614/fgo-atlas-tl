#!/usr/bin/env node
/**
 * Download all unique JP scripts for a given Atlas Academy War ID.
 * Usage: node tools/fetch_war.js <warId> [outDir]
 */
const fs = require('fs');
const path = require('path');

const warId = process.argv[2];
if (!warId) {
    console.error('Usage: node tools/fetch_war.js <warId> [outDir]');
    process.exit(1);
}

const outDir = path.resolve(process.argv[3] || path.join('tmp_war', `war_${warId}`));
const rawDir = path.join(outDir, 'raw');
const manifestPath = path.join(outDir, 'manifest.json');
fs.mkdirSync(rawDir, { recursive: true });

async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
}

async function fetchText(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.text();
}

async function runPool(items, concurrency, worker) {
    let idx = 0;
    const runners = Array.from({ length: concurrency }, async () => {
        while (idx < items.length) {
            const cur = idx++;
            await worker(items[cur], cur);
        }
    });
    await Promise.all(runners);
}

(async () => {
    const war = await fetchJson(`https://api.atlasacademy.io/nice/JP/war/${warId}`);
    const seen = new Set();
    const manifest = [];

    for (const spot of (war.spots || [])) {
        for (const q of (spot.quests || [])) {
            for (const ps of (q.phaseScripts || [])) {
                for (const sc of (ps.scripts || [])) {
                    const id = String(sc.scriptId);
                    if (!seen.has(id)) {
                        seen.add(id);
                        manifest.push({
                            scriptId: id,
                            questId: q.id,
                            questType: q.type,
                            questName: q.name,
                            phase: ps.phase,
                            scriptUrl: sc.script
                        });
                    }
                }
            }
        }
    }

    manifest.sort((a, b) => a.scriptId.localeCompare(b.scriptId));

    let downloaded = 0;
    let cached = 0;
    let totalBytes = 0;

    await runPool(manifest, 8, async (item) => {
        const outPath = path.join(rawDir, `${item.scriptId}.txt`);
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
            cached++;
            item.bytes = fs.statSync(outPath).size;
            totalBytes += item.bytes;
            return;
        }
        const txt = await fetchText(item.scriptUrl);
        fs.writeFileSync(outPath, txt, 'utf8');
        downloaded++;
        item.bytes = Buffer.byteLength(txt, 'utf8');
        totalBytes += item.bytes;
    });

    fs.writeFileSync(manifestPath, JSON.stringify({
        warId: war.id,
        warName: war.name,
        totalScripts: manifest.length,
        totalBytes,
        scripts: manifest
    }, null, 2), 'utf8');

    console.log(`Fetched war ${warId} (${war.name}): ${manifest.length} scripts (downloaded=${downloaded}, cached=${cached}), ${(totalBytes / 1024).toFixed(1)} KiB`);
})().catch(err => {
    console.error('Fetch failed:', err);
    process.exit(1);
});
