#!/usr/bin/env node
/**
 * Parse raw Atlas Academy JP script .txt files into clean dialogue JSON arrays
 * matching fgo-bilingual-reader.user.js scanDialogueNodes() 1:1.
 * Usage: node tools/parse_scripts.js <rawDir> <parsedDir> [--stats <statsPath>]
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
if (args.length < 2) {
    console.error('Usage: node tools/parse_scripts.js <rawDir> <parsedDir> [--stats <statsPath>]');
    process.exit(1);
}

const rawDir = path.resolve(args[0]);
const parsedDir = path.resolve(args[1]);
const statsIdx = args.indexOf('--stats');
const statsPath = statsIdx !== -1 && args[statsIdx + 1] ? path.resolve(args[statsIdx + 1]) : null;
const repoRoot = path.resolve(__dirname, '..');

fs.mkdirSync(parsedDir, { recursive: true });

function cleanInlineText(raw) {
    let s = raw;
    s = s.replace(/\[r\]/gi, '\n');
    s = s.replace(/\[line\s+\d+\]/gi, '');
    s = s.replace(/\[&([^:\]]*):([^\]]*)\]/g, '$1');
    s = s.replace(/\[#([^:\]]+):([^\]]+)\]/g, '$1($2)');
    s = s.replace(/\[#([^:\]]+)\]/g, '$1');
    s = s.replace(/\[%1\]/g, '\u0000MASTER\u0000');
    s = s.replace(/\[[^\]]*\]/g, '');
    s = s.replace(/\u0000MASTER\u0000/g, '[%1]');
    return s.replace(/\u00a0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function isDirectiveOnlyLine(trimmed) {
    if (!trimmed) return false;
    if (trimmed.startsWith('＄') || trimmed.startsWith('//')) return true;
    if (/^(\[[^\]]+\])+$/.test(trimmed)) {
        if (/\[(%1|#|&|line\s+\d+|r\b)/i.test(trimmed)) return false;
        return true;
    }
    return false;
}

function parseFgoScript(rawTxt) {
    const lines = rawTxt.split(/\r?\n/);
    const nodes = [];
    let seq = 1;
    let inChoiceBlock = false;
    let currentSpeaker = null;
    let buffer = [];

    function flushDialogue() {
        if (currentSpeaker === null) return;
        const text = cleanInlineText(buffer.join(''));
        if (text && !inChoiceBlock) {
            const entry = { id: String(seq++), jp: text };
            if (currentSpeaker) entry.jp_s = currentSpeaker;
            nodes.push(entry);
        }
        currentSpeaker = null;
        buffer = [];
    }

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed === '？！') {
            flushDialogue();
            inChoiceBlock = false;
            continue;
        }

        const choiceMatch = trimmed.match(/^？\d+：(.*)$/);
        if (choiceMatch) {
            flushDialogue();
            inChoiceBlock = true;
            const choiceText = cleanInlineText(choiceMatch[1]);
            if (choiceText) {
                nodes.push({ id: String(seq++), jp: choiceText, is_choice: true });
            }
            continue;
        }

        if (trimmed.startsWith('＠')) {
            flushDialogue();
            if (inChoiceBlock) {
                currentSpeaker = '';
                continue;
            }
            let sp = trimmed.slice(1).trim();
            sp = sp.replace(/^[A-Za-z0-9_]+：/, '').trim();
            sp = sp.replace(/=spot.*$/i, '').trim();
            currentSpeaker = cleanInlineText(sp);
            buffer = [];
            continue;
        }

        if (trimmed === '[k]' || trimmed === '[p]') {
            flushDialogue();
            continue;
        }

        if (isDirectiveOnlyLine(trimmed)) {
            if (trimmed === '[messageOff]' || trimmed === '[end]') flushDialogue();
            continue;
        }

        if (currentSpeaker !== null) {
            buffer.push(trimmed);
            if (/\[(?:k|p)\]\s*$/i.test(trimmed)) flushDialogue();
        } else if (!inChoiceBlock && !trimmed.startsWith('[')) {
            currentSpeaker = '';
            buffer = [trimmed];
            if (/\[(?:k|p)\]\s*$/i.test(trimmed)) flushDialogue();
        }
    }
    flushDialogue();
    return nodes;
}

const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.txt')).sort();
const speakerCounts = new Map();
const rubyPairs = new Map();
let totalEntries = 0;

for (const f of files) {
    const scriptId = f.replace(/\.txt$/i, '');
    const rawTxt = fs.readFileSync(path.join(rawDir, f), 'utf8');
    const nodes = parseFgoScript(rawTxt);
    fs.writeFileSync(path.join(parsedDir, `${scriptId}.json`), JSON.stringify(nodes, null, 2), 'utf8');
    totalEntries += nodes.length;

    for (const n of nodes) {
        if (n.jp_s) speakerCounts.set(n.jp_s, (speakerCounts.get(n.jp_s) || 0) + 1);
    }
    for (const m of rawTxt.matchAll(/\[#([^:\]]+):([^\]]+)\]/g)) {
        const key = `${m[1]}::${m[2].replace(/\s+/g, '')}`;
        if (!rubyPairs.has(key)) rubyPairs.set(key, { base: m[1], ruby: m[2].replace(/\s+/g, ''), count: 0 });
        rubyPairs.get(key).count++;
    }
}

console.log(`Parsed ${files.length} scripts, ${totalEntries} total entries -> ${parsedDir}`);

if (statsPath) {
    const glossaryPath = path.join(repoRoot, 'glossary.json');
    const glossary = fs.existsSync(glossaryPath) ? JSON.parse(fs.readFileSync(glossaryPath, 'utf8')) : {};
    const inGlossarySpeakers = [];
    const newSpeakers = [];
    for (const [sp, count] of [...speakerCounts.entries()].sort((a, b) => b[1] - a[1])) {
        if (glossary[sp]) inGlossarySpeakers.push({ jp_s: sp, zh: glossary[sp].zh, count });
        else newSpeakers.push({ jp_s: sp, count });
    }
    const rubyCandidates = [...rubyPairs.values()].filter(r => !glossary[r.base]).sort((a, b) => b.count - a.count);
    fs.mkdirSync(path.dirname(statsPath), { recursive: true });
    fs.writeFileSync(statsPath, JSON.stringify({
        totalScripts: files.length,
        totalEntries,
        inGlossarySpeakers,
        newSpeakers,
        rubyCandidates
    }, null, 2), 'utf8');
    console.log(`Stats written to ${statsPath} (newSpeakers=${newSpeakers.length}, rubyCandidates=${rubyCandidates.length})`);
}
