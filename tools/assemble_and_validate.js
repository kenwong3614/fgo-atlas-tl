#!/usr/bin/env node
/**
 * Merge minimal AI translation output ({id, s, t}) with parsed JP nodes,
 * backfill jp / jp_s / is_choice anchors, normalize glossary speakers, and validate.
 * Usage: node tools/assemble_and_validate.js <parsedJsonPath> <minTlJsonPath> <outPath>
 */
const fs = require('fs');
const path = require('path');

const [, , parsedPath, tlPath, outPath] = process.argv;
if (!parsedPath || !tlPath || !outPath) {
    console.error('Usage: node tools/assemble_and_validate.js <parsedJsonPath> <minTlJsonPath> <outPath>');
    process.exit(1);
}

const repoRoot = path.resolve(__dirname, '..');
const parsedNodes = JSON.parse(fs.readFileSync(path.resolve(parsedPath), 'utf8'));
const glossary = JSON.parse(fs.readFileSync(path.join(repoRoot, 'glossary.json'), 'utf8'));
const tlObj = JSON.parse(fs.readFileSync(path.resolve(tlPath), 'utf8'));
const tlMap = Array.isArray(tlObj)
    ? Object.fromEntries(tlObj.map(item => [String(item.id), item]))
    : tlObj;

const errors = [];
const warnings = [];
const assembled = {};

for (const node of parsedNodes) {
    const tl = tlMap[node.id];
    if (!tl) {
        errors.push(`Missing translation for id ${node.id}`);
        continue;
    }
    const t = String(tl.t ?? '').replace(/\\n/g, '\n').trim();
    let s = String(tl.s ?? '').trim();

    if (!t) errors.push(`Empty translation text at id ${node.id}`);
    if (t.includes(' / ')) errors.push(`Residual ' / ' line break at id ${node.id}: ${t}`);

    const jpMasterCount = (node.jp.match(/\[%1\]/g) || []).length;
    const zhMasterCount = (t.match(/\[%1\]/g) || []).length;
    if (jpMasterCount !== zhMasterCount) {
        errors.push(`[%1] count mismatch at id ${node.id}: jp=${jpMasterCount}, zh=${zhMasterCount}`);
    }

    if (node.is_choice) {
        s = '選項';
    } else if (node.jp_s && glossary[node.jp_s]) {
        const expectedZh = glossary[node.jp_s].zh;
        if (s !== expectedZh) {
            warnings.push(`Speaker normalized at id ${node.id}: "${s}" -> "${expectedZh}" (${node.jp_s})`);
            s = expectedZh;
        }
    }

    const entry = { s, t, jp: node.jp };
    if (node.is_choice) entry.is_choice = true;
    else if (node.jp_s) entry.jp_s = node.jp_s;
    assembled[node.id] = entry;
}

if (errors.length > 0) {
    console.log(JSON.stringify({ ok: false, errors, warnings, count: Object.keys(assembled).length }, null, 2));
    process.exit(1);
}

const resolvedOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
fs.writeFileSync(resolvedOut, JSON.stringify(assembled, null, 2), 'utf8');
console.log(JSON.stringify({ ok: true, errors: [], warnings, count: Object.keys(assembled).length, outPath: resolvedOut }, null, 2));
