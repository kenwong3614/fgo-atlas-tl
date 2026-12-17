#!/usr/bin/env node
/**
 * Validate glossary.json and all scripts/*.json in the repository.
 * Soft warnings (kana speakers / plain hiragana reading brackets) are printed
 * but never cause a non-zero exit — old files must keep passing.
 * Usage: node tools/validate_repo.js
 */
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const glossary = JSON.parse(fs.readFileSync(path.join(repoRoot, 'glossary.json'), 'utf8'));
const scriptsDir = path.join(repoRoot, 'scripts');
const files = fs.readdirSync(scriptsDir).filter(f => f.endsWith('.json')).sort();

const KANA_IN_SPEAKER = /[\u3041-\u3096\u30a1-\u30fa]/;
const PLAIN_HIRA_READING = /[（(][\u3040-\u309f\s]+[）)]/;

let totalEntries = 0;
let anchoredScripts = 0;
let anchoredEntries = 0;
const issues = [];
const softWarnings = [];

for (const f of files) {
    const data = JSON.parse(fs.readFileSync(path.join(scriptsDir, f), 'utf8'));
    const entries = Object.entries(data);
    if (entries.length === 0) issues.push(`${f}: empty file`);
    totalEntries += entries.length;

    const hasAnchors = entries.some(([, v]) => v && typeof v === 'object' && v.jp);
    if (hasAnchors) anchoredScripts++;

    for (const [k, v] of entries) {
        const t = typeof v === 'string' ? v : (v.t || '');
        const s = typeof v === 'string' ? '' : (v.s || '');
        if (!t.trim()) issues.push(`${f}#${k}: empty t`);
        if (t.includes(' / ')) issues.push(`${f}#${k}: residual ' / '`);
        if (v && typeof v === 'object' && v.jp) {
            anchoredEntries++;
            const jpM = (v.jp.match(/\[%1\]/g) || []).length;
            const zhM = (t.match(/\[%1\]/g) || []).length;
            if (jpM !== zhM) issues.push(`${f}#${k}: [%1] mismatch (jp=${jpM}, zh=${zhM})`);
        }
        // Soft warnings only — never fail the repo on historical files
        if (s && KANA_IN_SPEAKER.test(s)) {
            softWarnings.push(`${f}#${k}: speaker contains kana: "${s}"`);
        }
        if (PLAIN_HIRA_READING.test(t)) {
            softWarnings.push(`${f}#${k}: plain hiragana reading brackets in t`);
        }
    }
}

console.log(`glossary.json: ${Object.keys(glossary).length} entries`);
console.log(`scripts/*.json: ${files.length} files, ${totalEntries} entries (${anchoredScripts} anchored scripts / ${anchoredEntries} anchored lines)`);
console.log(`issues: ${issues.length}`);
console.log(`softWarnings: ${softWarnings.length} (informational only; do not fail)`);
if (softWarnings.length > 0) {
    console.log(softWarnings.slice(0, 20).join('\n'));
    if (softWarnings.length > 20) console.log(`... and ${softWarnings.length - 20} more`);
}
if (issues.length > 0) {
    console.error(issues.slice(0, 30).join('\n'));
    process.exit(1);
}
