#!/usr/bin/env node
/**
 * Validate glossary.json and all scripts/*.json in the repository.
 * Usage: node tools/validate_repo.js
 */
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const glossary = JSON.parse(fs.readFileSync(path.join(repoRoot, 'glossary.json'), 'utf8'));
const scriptsDir = path.join(repoRoot, 'scripts');
const files = fs.readdirSync(scriptsDir).filter(f => f.endsWith('.json')).sort();

let totalEntries = 0;
let anchoredScripts = 0;
let anchoredEntries = 0;
const issues = [];

for (const f of files) {
    const data = JSON.parse(fs.readFileSync(path.join(scriptsDir, f), 'utf8'));
    const entries = Object.entries(data);
    if (entries.length === 0) issues.push(`${f}: empty file`);
    totalEntries += entries.length;

    const hasAnchors = entries.some(([, v]) => v && typeof v === 'object' && v.jp);
    if (hasAnchors) anchoredScripts++;

    for (const [k, v] of entries) {
        const t = typeof v === 'string' ? v : (v.t || '');
        if (!t.trim()) issues.push(`${f}#${k}: empty t`);
        if (t.includes(' / ')) issues.push(`${f}#${k}: residual ' / '`);
        if (v && typeof v === 'object' && v.jp) {
            anchoredEntries++;
            const jpM = (v.jp.match(/\[%1\]/g) || []).length;
            const zhM = (t.match(/\[%1\]/g) || []).length;
            if (jpM !== zhM) issues.push(`${f}#${k}: [%1] mismatch (jp=${jpM}, zh=${zhM})`);
        }
    }
}

console.log(`glossary.json: ${Object.keys(glossary).length} entries`);
console.log(`scripts/*.json: ${files.length} files, ${totalEntries} entries (${anchoredScripts} anchored scripts / ${anchoredEntries} anchored lines)`);
console.log(`issues: ${issues.length}`);
if (issues.length > 0) {
    console.error(issues.slice(0, 30).join('\n'));
    process.exit(1);
}
