#!/usr/bin/env node
// Offline checker for repository-local Markdown and HTML links.
// Scope: *.md files, inline Markdown links/images, reference definitions, and
// simple HTML href/src attributes. Fenced code blocks are ignored. Project
// Markdown must use fenced code blocks (enforced by MD046), not indented blocks.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ignoredDirs = new Set(['.git', 'node_modules']);
const markdownFiles = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      markdownFiles.push(path.join(dir, entry.name));
    }
  }
}

walk(root);
markdownFiles.sort((a, b) => a.localeCompare(b));

let localLinks = 0;
let externalLinks = 0;
let anchorOnlyLinks = 0;
let ignoredSchemes = 0;
const broken = [];

function checkTarget(file, lineNo, rawTarget) {
  let target = rawTarget.trim();
  if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1);

  if (/^(https?:|mailto:|tel:|data:)/i.test(target)) {
    externalLinks += 1;
    return;
  }
  if (target.startsWith('#')) {
    anchorOnlyLinks += 1;
    return;
  }
  if (/^(?:[a-zA-Z]:[\\/]|\\\\|file:)/i.test(target)) {
    localLinks += 1;
    broken.push(`${path.relative(root, file)}:${lineNo} local absolute path is not portable: ${target}`);
    return;
  }
  if (!target || /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(target)) {
    ignoredSchemes += 1;
    return;
  }

  localLinks += 1;
  const withoutFragment = target.split('#')[0].split('?')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(withoutFragment);
  } catch {
    broken.push(`${path.relative(root, file)}:${lineNo} invalid escaping: ${target}`);
    return;
  }
  if (!decoded) return;

  const base = decoded.startsWith('/') ? root : path.dirname(file);
  const resolved = decoded.startsWith('/')
    ? path.resolve(root, `.${decoded}`)
    : path.resolve(base, decoded);
  const relative = path.relative(root, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    broken.push(`${path.relative(root, file)}:${lineNo} points outside repository: ${target}`);
  } else if (!existsSync(resolved)) {
    broken.push(`${path.relative(root, file)}:${lineNo} missing target: ${target}`);
  }
}

// Extract Markdown inline destinations while respecting <...> and balanced (...).
function inlineDestinations(line) {
  const destinations = [];
  for (let i = 0; i < line.length - 1; i += 1) {
    if (line[i] !== ']' || line[i + 1] !== '(') continue;
    let j = i + 2;
    while (j < line.length && /\s/.test(line[j])) j += 1;
    if (j >= line.length) continue;

    let raw = '';
    if (line[j] === '<') {
      j += 1;
      while (j < line.length && line[j] !== '>') {
        if (line[j] === '\\' && j + 1 < line.length) {
          raw += line[j + 1];
          j += 2;
        } else {
          raw += line[j];
          j += 1;
        }
      }
    } else {
      let depth = 0;
      while (j < line.length) {
        const char = line[j];
        if (char === '\\' && j + 1 < line.length) {
          raw += line[j + 1];
          j += 2;
          continue;
        }
        if (char === '(') {
          depth += 1;
          raw += char;
          j += 1;
          continue;
        }
        if (char === ')') {
          if (depth === 0) break;
          depth -= 1;
          raw += char;
          j += 1;
          continue;
        }
        if (/\s/.test(char) && depth === 0) break;
        raw += char;
        j += 1;
      }
    }
    if (raw) destinations.push(raw);
  }
  return destinations;
}

function htmlDestinations(line) {
  const destinations = [];
  const pattern = /<(?:a|img)\b[^>]*?\b(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  for (const match of line.matchAll(pattern)) destinations.push(match[1] ?? match[2]);
  return destinations;
}

for (const file of markdownFiles) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;

  lines.forEach((rawLine, index) => {
    const lineNo = index + 1;
    // Permit fences nested under list indentation or blockquote markers.
    const fenceLine = rawLine.replace(/^\s*(?:>\s*)+/, '');
    const fence = fenceLine.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (inFence) {
      if (fence && fence[1][0] === fenceChar && fence[1].length >= fenceLength && !fence[2].trim()) {
        inFence = false;
        fenceChar = '';
        fenceLength = 0;
      }
      return;
    }
    if (fence) {
      inFence = true;
      fenceChar = fence[1][0];
      fenceLength = fence[1].length;
      return;
    }

    // Inline code is literal content, not a rendered link.
    const line = rawLine.replace(/`+[^`]*?`+/g, '');
    for (const target of inlineDestinations(line)) checkTarget(file, lineNo, target);
    for (const target of htmlDestinations(line)) checkTarget(file, lineNo, target);
    const definition = line.match(/^\s*\[[^\]]+\]:\s*(<[^>]+>|\S+)/);
    if (definition) checkTarget(file, lineNo, definition[1]);
  });
}

if (broken.length > 0) {
  console.error(`Broken local links (${broken.length}):`);
  for (const item of broken) console.error(`- ${item}`);
  process.exit(1);
}

console.log(
  `Local links OK: ${localLinks} relative links across ${markdownFiles.length} Markdown files (*.md only); ` +
    `ignored ${externalLinks} external, ${anchorOnlyLinks} anchor-only, ${ignoredSchemes} other-scheme links.`
);
