#!/usr/bin/env node
/**
 * Build a minimal, dynamically-filtered prompt payload for a single parsed script.
 * Filters ONLY glossary terms and style_anchors.md sections that appear in the script.
 * When the script contains narration (empty jp_s), also include the 旁白（ナレーション） anchors.
 * Usage: node tools/prep_prompt.js <parsedJsonPath> [scriptId]
 */
const fs = require('fs');
const path = require('path');

const parsedPath = process.argv[2];
if (!parsedPath) {
    console.error('Usage: node tools/prep_prompt.js <parsedJsonPath> [scriptId]');
    process.exit(1);
}

const repoRoot = path.resolve(__dirname, '..');
const scriptId = process.argv[3] || path.basename(parsedPath, path.extname(parsedPath));

function parseStyleAnchors(mdPath) {
    if (!fs.existsSync(mdPath)) return new Map();
    const md = fs.readFileSync(mdPath, 'utf8');
    const sections = new Map();
    const parts = md.split(/^## /m).slice(1);
    for (const part of parts) {
        const firstLine = part.split(/\r?\n/)[0].trim();
        const jpMatch = firstLine.match(/（([^）]+)）\s*$/);
        if (jpMatch) {
            sections.set(jpMatch[1].trim(), '## ' + part.trim());
        }
    }
    return sections;
}

const nodes = JSON.parse(fs.readFileSync(path.resolve(parsedPath), 'utf8'));
const glossary = JSON.parse(fs.readFileSync(path.join(repoRoot, 'glossary.json'), 'utf8'));
const anchors = parseStyleAnchors(path.join(repoRoot, 'style_anchors.md'));

const fullText = nodes.map(n => (n.jp_s || '') + '\n' + n.jp).join('\n');
const speakersInScript = new Set(nodes.map(n => n.jp_s).filter(Boolean));
const hasNarration = nodes.some(n => !n.is_choice && !n.jp_s);

const matchedGlossary = [];
for (const [jpKey, val] of Object.entries(glossary)) {
    if (speakersInScript.has(jpKey) || fullText.includes(jpKey)) {
        matchedGlossary.push({ jp: jpKey, zh: val.zh, note: val.note || '' });
    }
}

function anchorSectionFor(speaker) {
    if (anchors.has(speaker)) return speaker;
    for (const key of anchors.keys()) {
        const aliases = key.split('／').map(x => x.trim()).filter(Boolean);
        if (aliases.includes(speaker)) return key;
    }
    return null;
}

const matchedAnchors = [];
const addedAnchorKeys = new Set();
for (const sp of speakersInScript) {
    const key = anchorSectionFor(sp);
    if (key && !addedAnchorKeys.has(key)) {
        matchedAnchors.push(anchors.get(key));
        addedAnchorKeys.add(key);
    }
}
// Narration lines have empty jp_s; include ナレーション anchors when present.
if (hasNarration && anchors.has('ナレーション') && !addedAnchorKeys.has('ナレーション')) {
    matchedAnchors.push(anchors.get('ナレーション'));
    addedAnchorKeys.add('ナレーション');
}

const compactLines = nodes.map(n => {
    const sp = n.is_choice ? '選項' : (n.jp_s || '');
    const jpEsc = n.jp.replace(/\n/g, '\\n');
    return n.id + '|' + sp + '|' + jpEsc;
});

console.log(JSON.stringify({
    scriptId,
    totalLines: nodes.length,
    glossaryCount: matchedGlossary.length,
    glossaryLines: matchedGlossary.map(g => '- ' + g.jp + ' => ' + g.zh + (g.note ? ' (' + g.note + ')' : '')).join('\n'),
    anchorText: matchedAnchors.join('\n\n'),
    scriptLines: compactLines.join('\n')
}, null, 2));
