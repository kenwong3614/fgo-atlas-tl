#!/usr/bin/env node
/**
 * Build a minimal, dynamically-filtered prompt payload for a single parsed script.
 * Filters ONLY glossary terms and style_anchors.md sections that appear in the script.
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

const fullText = nodes.map(n => `${n.jp_s || ''}\n${n.jp}`).join('\n');
const speakersInScript = new Set(nodes.map(n => n.jp_s).filter(Boolean));

const matchedGlossary = [];
for (const [jpKey, val] of Object.entries(glossary)) {
    if (speakersInScript.has(jpKey) || fullText.includes(jpKey)) {
        matchedGlossary.push({ jp: jpKey, zh: val.zh, note: val.note || '' });
    }
}

const matchedAnchors = [];
for (const sp of speakersInScript) {
    if (anchors.has(sp)) matchedAnchors.push(anchors.get(sp));
}

const compactLines = nodes.map(n => {
    const sp = n.is_choice ? '選項' : (n.jp_s || '');
    const jpEsc = n.jp.replace(/\n/g, '\\n');
    return `${n.id}|${sp}|${jpEsc}`;
});

console.log(JSON.stringify({
    scriptId,
    totalLines: nodes.length,
    glossaryCount: matchedGlossary.length,
    glossaryLines: matchedGlossary.map(g => `- ${g.jp} => ${g.zh}${g.note ? ` (${g.note})` : ''}`).join('\n'),
    anchorText: matchedAnchors.join('\n\n'),
    scriptLines: compactLines.join('\n')
}, null, 2));
