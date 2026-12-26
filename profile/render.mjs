import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

// 1. Sample Data (only used when profile/data/github.json does not exist)
function buildSampleData(username) {
  const weeks = [];
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 364);
  start.setDate(start.getDate() - start.getDay());

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cur = new Date(start);
  let total = 0;
  let dayIdx = 0;
  while (cur <= end) {
    const days = [];
    for (let w = 0; w < 7; w++) {
      const iso = cur.toISOString().slice(0, 10);
      let count = 0;
      if (dayIdx >= 190 && dayIdx < 208) {
        count = 3 + Math.floor(rand() * 8);
      } else if (dayIdx >= 355 && cur <= end) {
        count = 2 + Math.floor(rand() * 5);
      } else {
        const r = rand();
        count = r < 0.42 ? 0 : r < 0.72 ? 1 + Math.floor(rand() * 3) : r < 0.9 ? 4 + Math.floor(rand() * 5) : 9 + Math.floor(rand() * 6);
      }
      if (cur > end) count = 0;
      total += count;
      const level = count === 0 ? 'NONE' : count <= 2 ? 'FIRST_QUARTILE' : count <= 5 ? 'SECOND_QUARTILE' : count <= 8 ? 'THIRD_QUARTILE' : 'FOURTH_QUARTILE';
      days.push({ date: iso, weekday: w, contributionCount: count, contributionLevel: level });
      cur.setDate(cur.getDate() + 1);
      dayIdx += 1;
    }
    weeks.push({ contributionDays: days });
  }

  const flat = weeks.flatMap((w) => w.contributionDays);
  let longest = { length: 0, start: null, end: null };
  let run = 0;
  let rStart = null;
  for (const d of flat) {
    if (d.contributionCount > 0) {
      if (run === 0) rStart = d.date;
      run++;
      if (run >= longest.length) longest = { length: run, start: rStart, end: d.date };
    } else {
      run = 0;
      rStart = null;
    }
  }
  let idx = flat.length - 1;
  while (idx > 0 && flat[idx].contributionCount === 0) idx--;
  let cLen = 0;
  let cEnd = null;
  let cStart = null;
  while (idx >= 0 && flat[idx].contributionCount > 0) {
    if (cLen === 0) cEnd = flat[idx].date;
    cStart = flat[idx].date;
    cLen++;
    idx--;
  }

  return {
    fetchedAt: null,
    username,
    stats: { commits: 412, prs: 28, issues: 19, stars: 34, repos: 14, followers: 12 },
    calendar: { totalContributions: total, weeks },
    streaks: {
      currentStreak: { length: cLen, start: cStart, end: cEnd },
      longestStreak: longest
    },
    languages: [
      { name: 'Java', size: 440000, color: '#b07219' },
      { name: 'C', size: 190000, color: '#555555' },
      { name: 'Assembly', size: 130000, color: '#6E4C13' },
      { name: 'JavaScript', size: 110000, color: '#f1e05a' },
      { name: 'Shell', size: 80000, color: '#89e051' },
      { name: 'Python', size: 50000, color: '#3572A5' }
    ],
    projects: [
      {
        name: 'jvm-bytecode-inspector',
        url: `https://github.com/${username}`,
        description: 'Lightweight classfile parser and bytecode disassembler written in pure Java for systems study.',
        language: 'Java',
        tags: ['jvm', 'systems', 'bytecode'],
        stars: 14
      },
      {
        name: 'x86-boot-lab',
        url: `https://github.com/${username}`,
        description: 'Minimal x86 real-mode bootloader experiments, interrupt tables, and memory segmentation notes.',
        language: 'Assembly',
        tags: ['x86', 'osdev', 'low-level'],
        stars: 9
      },
      {
        name: 'dsa-visualizer-cli',
        url: `https://github.com/${username}`,
        description: 'Terminal workbench for benchmarking sorting algorithms, balanced trees, and graph traversals.',
        language: 'Java',
        tags: ['algorithms', 'cli', 'dsa'],
        stars: 7
      },
      {
        name: 'linux-dotfiles',
        url: `https://github.com/${username}`,
        description: 'Reproducible shell setup, terminal scripts, and keyboard-first workflow configurations.',
        language: 'Shell',
        tags: ['linux', 'shell', 'automation'],
        stars: 4
      }
    ],
    recentCommits: [
      { sha: '9f4c2a1', repoBranch: 'jvm-bytecode-inspector/main', message: 'feat(parser): decode constant pool methodref entries', timestamp: '26 Dec 2026 20:14 GMT+7' },
      { sha: '7b1d8e0', repoBranch: 'x86-boot-lab/main', message: 'refactor(gdt): document segment descriptor flags', timestamp: '25 Dec 2026 17:40 GMT+7' },
      { sha: '4e0a6c3', repoBranch: 'dsa-visualizer-cli/main', message: 'perf(graph): optimize Dijkstra binary heap decrease-key', timestamp: '23 Dec 2026 22:05 GMT+7' },
      { sha: '1c8f92b', repoBranch: 'linux-dotfiles/main', message: 'chore(shell): add build helper functions for local dev', timestamp: '21 Dec 2026 14:32 GMT+7' },
      { sha: 'c32a51d', repoBranch: 'jvm-bytecode-inspector/main', message: 'test(opcodes): add unit coverage for stack frame ops', timestamp: '19 Dec 2026 19:18 GMT+7' },
      { sha: '8a5e0f4', repoBranch: 'x86-boot-lab/main', message: 'docs: add Feynman breakdown of protected mode switch', timestamp: '17 Dec 2026 11:09 GMT+7' }
    ]
  };
}

// 2. Utilities: XML Escaping, Text Truncation, Wrapping, Dates
function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function truncate(str, maxLen) {
  const s = String(str ?? '').trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1).trimEnd()}…`;
}

function wrapLines(str, maxChars, maxLines = 2) {
  const words = String(str ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const remainder = words.slice(usedWords).join(' ');
    lines.push(truncate(remainder, maxChars));
  }
  return lines.slice(0, maxLines);
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 3. Font Subsetting (JetBrains Mono embedded as base64 WOFF2 per card)
const fontCache = {};

async function loadFontBuffers() {
  if (fontCache.loaded) return fontCache;
  const resolveFont = (file) => require.resolve(`@fontsource/jetbrains-mono/files/${file}`);
  fontCache.regLatin = await fs.readFile(resolveFont('jetbrains-mono-latin-400-normal.woff2'));
  fontCache.boldLatin = await fs.readFile(resolveFont('jetbrains-mono-latin-700-normal.woff2'));
  try {
    fontCache.regViet = await fs.readFile(resolveFont('jetbrains-mono-vietnamese-400-normal.woff2'));
    fontCache.boldViet = await fs.readFile(resolveFont('jetbrains-mono-vietnamese-700-normal.woff2'));
  } catch {
    fontCache.regViet = null;
    fontCache.boldViet = null;
  }
  fontCache.loaded = true;
  return fontCache;
}

async function buildFontCss(textContent) {
  const fonts = await loadFontBuffers();
  const uniqueChars = [...new Set([...String(textContent || ' ')])].join('');
  const hasExtended = [...uniqueChars].some((ch) => ch.codePointAt(0) > 0x024f);

  const [regSub, boldSub] = await Promise.all([
    subsetFont(fonts.regLatin, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fonts.boldLatin, uniqueChars, { targetFormat: 'woff2' })
  ]);

  let css = `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');
}`;

  if (hasExtended && fonts.regViet && fonts.boldViet) {
    const [regV, boldV] = await Promise.all([
      subsetFont(fonts.regViet, uniqueChars, { targetFormat: 'woff2' }),
      subsetFont(fonts.boldViet, uniqueChars, { targetFormat: 'woff2' })
    ]);
    css += `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${regV.toString('base64')}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url(data:font/woff2;base64,${boldV.toString('base64')}) format('woff2');
}`;
  }

  return css.trim();
}

// 4. Icon Lookup (simple-icons + minimal clean line-icon fallbacks)
const iconIndex = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === 'object' && val.path && val.slug) {
    iconIndex.set(val.slug.toLowerCase(), val.path);
    iconIndex.set(val.title.toLowerCase(), val.path);
  }
}

const ICON_ALIASES = {
  'c++': 'cplusplus',
  'c#': 'dotnet',
  'node.js': 'nodedotjs',
  'next.js': 'nextdotjs',
  shell: 'gnubash',
  bash: 'gnubash',
  fish: 'fishshell',
  html: 'html5',
  css: 'css3',
  scss: 'sass',
  postgres: 'postgresql',
  sql: 'mysql',
  makefile: 'gnu',
  dockerfile: 'docker',
  'jupyter notebook': 'jupyter'
};

const CUSTOM_LINE_ICONS = {
  'x86 assembly': `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="1.5"/>
    <rect x="9.5" y="9.5" width="5" height="5" rx="0.5"/>
    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>
  </g>`,
  assembly: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="1.5"/>
    <rect x="9.5" y="9.5" width="5" height="5" rx="0.5"/>
    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>
  </g>`,
  java: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 10h10v4a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5v-4z"/>
    <path d="M15 11h2a2.5 2.5 0 0 1 0 5h-2"/>
    <path d="M8 6.5c0-1.5 1.2-1.5 1.2-3M11.5 6.5c0-1.5 1.2-1.5 1.2-3"/>
    <path d="M4 21h13"/>
  </g>`,
  _default: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="8 7 3 12 8 17"/>
    <polyline points="16 7 21 12 16 17"/>
    <line x1="13.5" y1="5.5" x2="10.5" y2="18.5"/>
  </g>`
};

function renderIconMarkup(name, x, y, size, color) {
  const key = String(name || '').toLowerCase().trim();
  if (CUSTOM_LINE_ICONS[key]) {
    return `<g transform="translate(${x}, ${y}) scale(${(size / 24).toFixed(4)})" color="${color}">${CUSTOM_LINE_ICONS[key]}</g>`;
  }
  const alias = ICON_ALIASES[key] || key.replace(/[^a-z0-9]/g, '');
  const d = iconIndex.get(key) || iconIndex.get(alias);
  if (d) {
    return `<g transform="translate(${x}, ${y}) scale(${(size / 24).toFixed(4)})"><path d="${d}" fill="${color}"/></g>`;
  }
  return `<g transform="translate(${x}, ${y}) scale(${(size / 24).toFixed(4)})" color="${color}">${CUSTOM_LINE_ICONS._default}</g>`;
}

// 5. 5x7 Pixel Font for Header Name ("FISH" or any uppercase string)
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000']
};

// 6. Avatar Processing (40x40 Mosaic in 7 Green Shades + White BG Detection)
const AVATAR_SHADES = {
  light: ['#C9F0D4', '#A7E3B8', '#7AD694', '#4CC96E', '#16A34A', '#0D6E32', '#06451E'],
  dark: ['#0A2C19', '#0E4429', '#065A2E', '#006D32', '#109443', '#1FB954', '#00FF41']
};

async function readAvatarMatrix(photoRelPath) {
  const size = 40;
  const fullPath = path.join(ROOT, photoRelPath);

  try {
    await fs.access(fullPath);
  } catch {
    console.warn(`Warning: ${photoRelPath} not found. Rendering fallback pixel emblem.`);
    const grid = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const dx = x - 19.5;
        const dy = y - 19.5;
        const d = Math.hypot(dx, dy);
        if (d > 17.5) return { bg: true, lum: 1 };
        const lum = Math.max(0.08, Math.min(0.95, 1 - d / 20));
        return { bg: false, lum };
      })
    );
    return grid;
  }

  const { data, info } = await sharp(fullPath)
    .ensureAlpha()
    .resize(size, size, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const isNearWhite = (idx) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    return a < 40 || (r >= 240 && g >= 240 && b >= 240);
  };

  const bgMask = new Uint8Array(size * size);
  const queue = [];
  const trySeed = (x, y) => {
    const pos = y * size + x;
    if (bgMask[pos]) return;
    if (isNearWhite(pos * info.channels)) {
      bgMask[pos] = 1;
      queue.push(pos);
    }
  };

  for (let i = 0; i < size; i++) {
    trySeed(i, 0);
    trySeed(i, size - 1);
    trySeed(0, i);
    trySeed(size - 1, i);
  }

  let head = 0;
  while (head < queue.length) {
    const pos = queue[head++];
    const x = pos % size;
    const y = (pos - x) / size;
    const neighbors = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1]
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const npos = ny * size + nx;
      if (bgMask[npos]) continue;
      if (isNearWhite(npos * info.channels)) {
        bgMask[npos] = 1;
        queue.push(npos);
      }
    }
  }

  const grid = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      const pos = y * size + x;
      if (bgMask[pos]) {
        row.push({ bg: true, lum: 1 });
      } else {
        const idx = pos * info.channels;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        row.push({ bg: false, lum });
      }
    }
    grid.push(row);
  }
  return grid;
}

// 7. Shared SVG Shell & Sample Badge Helper
function sampleBadge(width, theme, isSample) {
  if (!isSample) return '';
  const x = width - 118;
  return `
  <g transform="translate(${x}, 20)">
    <rect width="94" height="22" rx="4" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
    <text x="47" y="15" text-anchor="middle" font-size="10" font-weight="700" fill="${theme.secondary}">Sample data</text>
  </g>`;
}

async function wrapSvg({ width, height, title, theme, style, defs = '', body, textForFont }) {
  const fontCss = await buildFontCss(textForFont);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>${defs}</defs>
  <style>
${fontCss}
text { font-family: 'JetBrains Mono', monospace; }
${style}
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>`;
}

// 8. Card Generators (All 9 Cards)

// CARD 1: Header (1280x420)
async function renderHeaderCard(config, theme, mode, avatarGrid) {
  const W = 1280;
  const H = 420;
  const shades = AVATAR_SHADES[mode];
  const sq = theme.squares;

  const avX0 = 36;
  const avY0 = 40;
  const avPitch = 8.5;
  const avSize = 7.2;
  let avatarRects = '';

  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const cell = avatarGrid[y][x];
      const rx = (avX0 + x * avPitch).toFixed(1);
      const ry = (avY0 + y * avPitch).toFixed(1);
      let fill = sq[0];
      if (!cell.bg) {
        const idx =
          mode === 'light'
            ? Math.min(6, Math.max(0, Math.floor((1 - cell.lum) * 7)))
            : Math.min(6, Math.max(0, Math.floor(cell.lum * 7)));
        fill = shades[idx];
      }
      const delay = (((x + y) / 78) * 1.4).toFixed(2);
      avatarRects += `<rect class="av-sq" x="${rx}" y="${ry}" width="${avSize}" height="${avSize}" rx="1.6" fill="${fill}" style="animation-delay:${delay}s"/>`;
    }
  }

  const nameText = (config.name || 'FISH').toUpperCase();
  const glyphCols = [];
  for (let i = 0; i < nameText.length; i++) {
    const glyph = PIXEL_FONT_5X7[nameText[i]] || PIXEL_FONT_5X7[' '];
    const w = glyph[0].length;
    for (let c = 0; c < w; c++) {
      glyphCols.push(glyph.map((row) => row[c] === '1'));
    }
    if (i < nameText.length - 1) {
      glyphCols.push([false, false, false, false, false, false, false]);
    }
  }

  const cols = Math.max(29, glyphCols.length + 6);
  const rows = 9;
  const colOffset = Math.floor((cols - glyphCols.length) / 2);
  const rowOffset = 1;

  const gridX0 = 420;
  const gridY0 = 36;
  const availW = W - gridX0 - 36;
  const pitch = Math.min(26, Math.floor((availW + 4) / cols));
  const cellSize = pitch - 4;
  const gridW = cols * pitch - 4;
  const gridH = rows * pitch - 4;

  const rand = seededRand(4242);
  let bgGridRects = '';
  let nameClipRects = '';
  let nameLitRects = '';

  const accentFill = mode === 'dark' ? sq[4] : sq[3];
  const accentStroke = mode === 'dark' ? '#9AFFB4' : sq[4];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = gridX0 + c * pitch;
      const py = gridY0 + r * pitch;
      const bgLevel = Math.floor(rand() * 3);
      const isLetter =
        c >= colOffset &&
        c < colOffset + glyphCols.length &&
        r >= rowOffset &&
        r < rowOffset + 7 &&
        glyphCols[c - colOffset][r - rowOffset];

      const bgDelay = (c * 0.03 + r * 0.02).toFixed(2);
      bgGridRects += `<rect class="bg-sq" x="${px}" y="${py}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="${sq[bgLevel]}" style="animation-delay:${bgDelay}s"/>`;

      if (isLetter) {
        const litDelay = (0.7 + (c - colOffset) * 0.055).toFixed(2);
        nameLitRects += `<rect class="lit-sq" x="${px}" y="${py}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="${accentFill}" stroke="${accentStroke}" stroke-width="0.8" style="animation-delay:${litDelay}s"/>`;
        nameClipRects += `<rect x="${px}" y="${py}" width="${cellSize}" height="${cellSize}" rx="3.5"/>`;
      }
    }
  }

  const textY0 = gridY0 + gridH + 42;
  const locationLine = `● ${config.location}   ·   @${config.username}`;

  const defs = `
    <clipPath id="name-clip-${mode}">${nameClipRects}</clipPath>
    <linearGradient id="sweep-grad-${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${mode === 'dark' ? '0.55' : '0.68'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>`;

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .av-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: av-loop 12s ease-in-out infinite both;
  }
  .bg-sq {
    animation: bg-loop 12s ease-in-out infinite both;
  }
  .lit-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: lit-loop 12s ease-in-out infinite both;
  }
  .sweep-bar {
    animation: sweep-loop 12s ease-in-out infinite both;
  }
  .meta-line {
    animation: meta-loop 12s ease-out infinite both;
  }
}
@keyframes av-loop {
  0% { opacity: 0; transform: scale(0.35); }
  6% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0; transform: scale(0.4); }
}
@keyframes bg-loop {
  0% { opacity: 0.15; }
  8% { opacity: 1; }
  84% { opacity: 1; }
  92%, 100% { opacity: 0.15; }
}
@keyframes lit-loop {
  0%, 5% { opacity: 0; transform: scale(0.45); }
  12% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0; transform: scale(0.45); }
}
@keyframes sweep-loop {
  0%, 24% { transform: translateX(-220px); opacity: 0; }
  28% { opacity: 1; }
  46% { transform: translateX(${gridW + 220}px); opacity: 1; }
  50%, 100% { transform: translateX(${gridW + 220}px); opacity: 0; }
}
@keyframes meta-loop {
  0%, 8% { opacity: 0; transform: translateY(6px); }
  16% { opacity: 1; transform: translateY(0); }
  84% { opacity: 1; transform: translateY(0); }
  92%, 100% { opacity: 0; transform: translateY(4px); }
}`;

  const body = `
  <g>${avatarRects}</g>
  <g>${bgGridRects}</g>
  <g>${nameLitRects}</g>
  <g clip-path="url(#name-clip-${mode})">
    <rect class="sweep-bar" x="${gridX0}" y="${gridY0 - 20}" width="150" height="${gridH + 40}" fill="url(#sweep-grad-${mode})" transform="skewX(-20)"/>
  </g>
  <g class="meta-line" style="animation-delay:0.8s">
    <text x="${gridX0}" y="${textY0}" font-size="18" font-weight="700" fill="${theme.text}">${esc(config.role)}</text>
  </g>
  <g class="meta-line" style="animation-delay:1.0s">
    <text x="${gridX0}" y="${textY0 + 30}" font-size="13.5" font-weight="400" fill="${theme.secondary}">${esc(config.subtitle)}</text>
  </g>
  <g class="meta-line" style="animation-delay:1.2s">
    <text x="${gridX0}" y="${textY0 + 62}" font-size="13" font-weight="700" fill="${sq[3]}">●</text>
    <text x="${gridX0 + 18}" y="${textY0 + 62}" font-size="13" font-weight="400" fill="${theme.secondary}">${esc(config.location)}   ·   @${esc(config.username)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — ${config.role}`,
    theme,
    defs,
    style,
    body,
    textForFont: `${config.role}${config.subtitle}${locationLine}`
  });
}

// CARD 2: Recent Commits ($ git log --all --graph) (1280x388)
async function renderCommitsCard(data, theme, mode, isSample) {
  const W = 1280;
  const commits = (data.recentCommits || []).slice(0, 6);
  const rowH = 50;
  const startY = 74;
  const H = startY + Math.max(1, commits.length) * rowH + 22;
  const sq = theme.squares;
  const accent = mode === 'dark' ? sq[4] : sq[3];

  const lineX = 44;
  const lineStartY = startY + 12;
  const lineEndY = startY + Math.max(0, commits.length - 1) * rowH + 12;
  const lineLen = Math.max(10, lineEndY - lineStartY);

  let rowsMarkup = '';
  let collectedText = '$ git log --all --graph Sample data No public commits found yet.';

  if (commits.length === 0) {
    rowsMarkup = `<text x="36" y="${startY + 24}" font-size="14" fill="${theme.secondary}">No public commits found yet.</text>`;
  } else {
    commits.forEach((c, i) => {
      const y = startY + i * rowH;
      const delay = (0.35 + i * 0.24).toFixed(2);
      const msg = truncate(c.message, 98);
      collectedText += `${c.sha}${c.repoBranch}${c.timestamp}${msg}`;

      rowsMarkup += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${lineX - 5.5}" y="${y + 6.5}" width="11" height="11" rx="2.5" fill="${accent}" stroke="${theme.card}" stroke-width="2"/>
        <text x="72" y="${y + 16}" font-size="13.5" font-weight="700" fill="${accent}">${esc(c.sha)}</text>
        <text x="148" y="${y + 16}" font-size="13.5" font-weight="700" fill="${theme.text}">${esc(truncate(c.repoBranch, 46))}</text>
        <text x="${W - 36}" y="${y + 16}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.secondary}">${esc(c.timestamp)}</text>
        <text x="72" y="${y + 36}" font-size="12.5" font-weight="400" fill="${theme.secondary}">${esc(msg)}</text>
        ${i < commits.length - 1 ? `<line x1="72" y1="${y + 46}" x2="${W - 36}" y2="${y + 46}" stroke="${theme.border}" stroke-width="1" stroke-dasharray="3 4"/>` : ''}
      </g>`;
    });
  }

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .branch-line {
    stroke-dasharray: ${lineLen};
    stroke-dashoffset: 0;
    animation: draw-line 12s ease-in-out infinite both;
  }
  .commit-row {
    animation: row-pop 12s ease-out infinite both;
  }
}
@keyframes draw-line {
  0%, 2% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
  18% { stroke-dashoffset: 0; opacity: 1; }
  84% { stroke-dashoffset: 0; opacity: 1; }
  92%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
}
@keyframes row-pop {
  0% { opacity: 0; transform: translateX(-10px); }
  7% { opacity: 1; transform: translateX(0); }
  84% { opacity: 1; transform: translateX(0); }
  92%, 100% { opacity: 0; transform: translateX(-6px); }
}`;

  const body = `
  <text x="36" y="42" font-size="15" font-weight="700" fill="${theme.text}">$ git log --all --graph</text>
  ${sampleBadge(W, theme, isSample)}
  <line x1="36" y1="56" x2="${W - 36}" y2="56" stroke="${theme.border}" stroke-width="1"/>
  ${commits.length > 1 ? `<line class="branch-line" x1="${lineX}" y1="${lineStartY}" x2="${lineX}" y2="${lineEndY}" stroke="${sq[2]}" stroke-width="2.5" stroke-linecap="round"/>` : ''}
  ${rowsMarkup}`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Recent Git Commits',
    theme,
    style,
    body,
    textForFont: collectedText
  });
}

// CARD 3: Stack ($ ls stack/) (1280px wide, 8 square tiles per row)
async function renderStackCard(config, data, theme, mode, isSample) {
  const W = 1280;
  const sq = theme.squares;
  const iconColor = mode === 'dark' ? sq[4] : sq[3];

  const fallbackPool = ['C', 'Python', 'JavaScript', 'Shell', 'SQL', 'Docker', 'HTML', 'CSS'];
  const combined = [];
  const seen = new Set();
  const pushUnique = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    if (norm === 'assembly' && seen.has('x86 assembly')) return;
    if (seen.has(norm)) return;
    seen.add(norm);
    combined.push(clean);
  };

  for (const item of config.coreStack || []) pushUnique(item);
  for (const lang of data.languages || []) pushUnique(lang.name);
  for (const fb of fallbackPool) {
    if (combined.length >= 8) break;
    pushUnique(fb);
  }

  const targetCount = combined.length >= 16 ? 16 : 8;
  const items = combined.slice(0, targetCount);
  const rows = Math.ceil(items.length / 8);

  const padX = 36;
  const gap = 16;
  const tileW = Math.floor((W - padX * 2 - gap * 7) / 8);
  const tileH = 112;
  const startY = 74;
  const H = startY + rows * tileH + (rows - 1) * gap + 28;

  let tilesMarkup = '';
  let textForFont = '$ ls stack/ Sample data';

  items.forEach((name, idx) => {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = padX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const delay = (0.12 + (col + row * 2) * 0.08).toFixed(2);
    const displayName = truncate(name, 13);
    textForFont += displayName;

    tilesMarkup += `
    <g class="stack-tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="8" fill="${sq[0]}" stroke="${theme.border}" stroke-width="1.2"/>
      <rect x="${x + 10}" y="${y + 10}" width="6" height="6" rx="1.5" fill="${idx < (config.coreStack?.length || 0) ? iconColor : sq[2]}"/>
      ${renderIconMarkup(name, x + (tileW - 38) / 2, y + 24, 38, iconColor)}
      <text x="${x + tileW / 2}" y="${y + 92}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(displayName)}</text>
    </g>`;
  });

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .stack-tile {
    transform-box: fill-box;
    transform-origin: center;
    animation: tile-flip 11s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
  }
}
@keyframes tile-flip {
  0% { opacity: 0; transform: scale(0.75) scaleY(0.2); }
  9% { opacity: 1; transform: scale(1) scaleY(1); }
  84% { opacity: 1; transform: scale(1) scaleY(1); }
  93%, 100% { opacity: 0; transform: scale(0.8) scaleY(0.25); }
}`;

  const body = `
  <text x="36" y="42" font-size="15" font-weight="700" fill="${theme.text}">$ ls stack/</text>
  ${sampleBadge(W, theme, isSample)}
  <line x1="36" y1="56" x2="${W - 36}" y2="56" stroke="${theme.border}" stroke-width="1"/>
  ${tilesMarkup}`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Tech Stack: ${items.join(', ')}`,
    theme,
    style,
    body,
    textForFont
  });
}

// CARD 4: Stats ($ git stats) (630x340, half width)
async function renderStatsCard(data, theme, mode, isSample) {
  const W = 630;
  const H = 340;
  const sq = theme.squares;
  const s = data.stats || { commits: 0, prs: 0, issues: 0, stars: 0, repos: 0 };

  const metrics = [
    { label: 'Commits', value: s.commits },
    { label: 'PRs', value: s.prs },
    { label: 'Issues', value: s.issues },
    { label: 'Stars', value: s.stars },
    { label: 'Repos', value: s.repos }
  ];

  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const maxBlocks = 10;
  const colW = 104;
  const startX = 56;
  const baseY = 278;
  const blockW = 48;
  const blockH = 14;
  const blockGap = 4;

  let towersMarkup = '';
  let textForFont = '$ git stats Sample data';

  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * colW + blockW / 2;
    const bx = startX + colIdx * colW;
    const blocks =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)));

    const numText = formatNumber(m.value);
    textForFont += `${m.label}${numText}`;

    for (let b = 0; b < maxBlocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      towersMarkup += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${sq[0]}" opacity="0.65"/>`;
    }

    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.5));
      const delay = (0.15 + colIdx * 0.14 + b * 0.06).toFixed(2);
      towersMarkup += `<rect class="drop-blk" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${sq[shadeIdx]}" style="animation-delay:${delay}s"/>`;
    }

    const numY = baseY - blocks * (blockH + blockGap) - 10;
    const numDelay = (0.25 + colIdx * 0.14 + blocks * 0.06).toFixed(2);
    towersMarkup += `
      <text class="stat-num" x="${cx}" y="${numY}" text-anchor="middle" font-size="15" font-weight="700" fill="${mode === 'dark' ? sq[4] : sq[4]}" style="animation-delay:${numDelay}s">${esc(numText)}</text>
      <text x="${cx}" y="${baseY + 24}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${theme.secondary}">${esc(m.label)}</text>`;
  });

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .drop-blk {
    animation: blk-drop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
  }
  .stat-num {
    animation: num-pop 12s ease-out infinite both;
  }
}
@keyframes blk-drop {
  0% { opacity: 0; transform: translateY(-28px); }
  7% { opacity: 1; transform: translateY(0); }
  84% { opacity: 1; transform: translateY(0); }
  92%, 100% { opacity: 0; transform: translateY(10px); }
}
@keyframes num-pop {
  0% { opacity: 0; transform: translateY(-8px); }
  7% { opacity: 1; transform: translateY(0); }
  84% { opacity: 1; transform: translateY(0); }
  92%, 100% { opacity: 0; transform: translateY(0); }
}`;

  const body = `
  <text x="28" y="40" font-size="15" font-weight="700" fill="${theme.text}">$ git stats</text>
  ${sampleBadge(W, theme, isSample)}
  <line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${theme.border}" stroke-width="1"/>
  ${towersMarkup}`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'GitHub Stats',
    theme,
    style,
    body,
    textForFont
  });
}

// CARD 5: Languages ($ cloc --languages) (630x340, half width)
async function renderLanguagesCard(data, theme, mode, isSample) {
  const W = 630;
  const H = 340;
  const sq = theme.squares;

  const rawLangs = (data.languages || []).filter((l) => l.size > 0);
  const totalSize = rawLangs.reduce((sum, l) => sum + l.size, 0);

  const palette =
    mode === 'dark'
      ? ['#00FF41', '#1FB954', '#006D32', '#38D9A9', '#74C0FC', '#2B4C38']
      : ['#0D6E32', '#16A34A', '#4CC96E', '#0F766E', '#65A30D', '#A7E3B8'];

  let entries = [];
  if (totalSize > 0) {
    const top = rawLangs.slice(0, 5);
    const restSize = rawLangs.slice(5).reduce((sum, l) => sum + l.size, 0);
    const base = restSize > 0 ? [...top, { name: 'Other', size: restSize }] : top;

    const exact = base.map((e, i) => ({
      name: e.name,
      exact: (e.size / totalSize) * 100,
      pct: Math.floor((e.size / totalSize) * 100),
      color: palette[i % palette.length]
    }));

    let remainder = 100 - exact.reduce((s, e) => s + e.pct, 0);
    const byFrac = [...exact].sort((a, b) => (b.exact - b.pct) - (a.exact - a.pct));
    for (let i = 0; i < remainder; i++) {
      byFrac[i % byFrac.length].pct += 1;
    }
    entries = exact.filter((e) => e.pct > 0);
  } else {
    entries = [{ name: 'No data', pct: 100, color: sq[1] }];
  }

  const cells = [];
  for (const e of entries) {
    for (let k = 0; k < e.pct; k++) cells.push(e.color);
  }
  while (cells.length < 100) cells.push(sq[0]);

  const gridX0 = 32;
  const gridY0 = 80;
  const cellSize = 19;
  const cellGap = 4;

  let gridMarkup = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX0 + c * (cellSize + cellGap);
    const y = gridY0 + r * (cellSize + cellGap);
    const delay = (0.08 + i * 0.018).toFixed(2);
    gridMarkup += `<rect class="lang-sq" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="${cells[i]}" style="animation-delay:${delay}s"/>`;
  }

  let legendMarkup = '';
  let textForFont = '$ cloc --languages Sample data %';
  const legX = 296;
  const legY0 = 98;
  entries.forEach((e, i) => {
    const y = legY0 + i * 36;
    const label = truncate(e.name, 16);
    const pctStr = `${e.pct}%`;
    textForFont += `${label}${pctStr}`;
    const delay = (0.35 + i * 0.14).toFixed(2);

    legendMarkup += `
    <g class="leg-row" style="animation-delay:${delay}s">
      <rect x="${legX}" y="${y - 12}" width="14" height="14" rx="3" fill="${e.color}"/>
      <text x="${legX + 24}" y="${y}" font-size="13.5" font-weight="700" fill="${theme.text}">${esc(label)}</text>
      <text x="${W - 32}" y="${y}" text-anchor="end" font-size="13.5" font-weight="400" fill="${theme.secondary}">${esc(pctStr)}</text>
    </g>`;
  });

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .lang-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: lang-pop 12s ease-out infinite both;
  }
  .leg-row {
    animation: leg-in 12s ease-out infinite both;
  }
}
@keyframes lang-pop {
  0% { opacity: 0.12; transform: scale(0.35); }
  5% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0.12; transform: scale(0.4); }
}
@keyframes leg-in {
  0% { opacity: 0; transform: translateX(8px); }
  7% { opacity: 1; transform: translateX(0); }
  84% { opacity: 1; transform: translateX(0); }
  92%, 100% { opacity: 0; transform: translateX(4px); }
}`;

  const body = `
  <text x="28" y="40" font-size="15" font-weight="700" fill="${theme.text}">$ cloc --languages</text>
  ${sampleBadge(W, theme, isSample)}
  <line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${theme.border}" stroke-width="1"/>
  ${gridMarkup}
  ${legendMarkup}`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Top Languages',
    theme,
    style,
    body,
    textForFont
  });
}

// CARD 6: Streak ($ git log --since="1 year ago") (1280x292)
async function renderStreakCard(data, theme, mode, isSample) {
  const W = 1280;
  const H = 292;
  const sq = theme.squares;

  const weeks = (data.calendar?.weeks || []).slice(-53);
  const totalContribs = data.calendar?.totalContributions || 0;
  const curStreak = data.streaks?.currentStreak || { length: 0, start: null, end: null };
  const longStreak = data.streaks?.longestStreak || { length: 0, start: null, end: null };

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const streakOrder = new Map();
  let orderIdx = 0;
  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      if (longStreak.start && longStreak.end && d.date >= longStreak.start && d.date <= longStreak.end && d.contributionCount > 0) {
        streakOrder.set(d.date, orderIdx++);
      }
    }
  }

  const graphX0 = 36;
  const graphY0 = 96;
  const cellSize = 13;
  const pitch = 16;
  const highlightFill = mode === 'dark' ? sq[4] : sq[4];
  const highlightStroke = mode === 'dark' ? '#FFFFFF' : '#063819';

  let calMarkup = '';
  let monthLabels = '';
  let lastMonth = '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  weeks.forEach((week, wi) => {
    const firstDay = week.contributionDays?.[0];
    if (firstDay) {
      const m = months[Number(firstDay.date.slice(5, 7)) - 1];
      if (m !== lastMonth && wi > 0) {
        monthLabels += `<text x="${graphX0 + wi * pitch}" y="${graphY0 - 10}" font-size="10.5" fill="${theme.secondary}">${m}</text>`;
        lastMonth = m;
      } else if (wi === 0) {
        lastMonth = m;
      }
    }

    for (const day of week.contributionDays || []) {
      const x = graphX0 + wi * pitch;
      const y = graphY0 + day.weekday * pitch;
      const lvl = levelMap[day.contributionLevel] ?? (day.contributionCount > 0 ? 2 : 0);
      const baseDelay = (wi * 0.02 + day.weekday * 0.015).toFixed(2);
      calMarkup += `<rect class="cal-sq" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${sq[lvl]}" style="animation-delay:${baseDelay}s"/>`;

      if (streakOrder.has(day.date)) {
        const sIdx = streakOrder.get(day.date);
        const step = Math.min(0.11, 2.2 / Math.max(1, streakOrder.size));
        const sDelay = (1.35 + sIdx * step).toFixed(2);
        calMarkup += `<rect class="streak-sq" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${highlightFill}" stroke="${highlightStroke}" stroke-width="1.6" style="animation-delay:${sDelay}s"/>`;
      }
    }
  });

  const legendY = graphY0 + 7 * pitch + 24;
  let legendSwatches = `<text x="${graphX0}" y="${legendY + 10}" font-size="11" fill="${theme.secondary}">Less</text>`;
  sq.forEach((col, i) => {
    legendSwatches += `<rect x="${graphX0 + 36 + i * 16}" y="${legendY}" width="11" height="11" rx="2" fill="${col}"/>`;
  });
  legendSwatches += `<text x="${graphX0 + 36 + 5 * 16 + 4}" y="${legendY + 10}" font-size="11" fill="${theme.secondary}">More</text>`;
  legendSwatches += `<rect x="${graphX0 + 185}" y="${legendY}" width="11" height="11" rx="2" fill="${highlightFill}" stroke="${highlightStroke}" stroke-width="1.4"/>`;
  legendSwatches += `<text x="${graphX0 + 204}" y="${legendY + 10}" font-size="11" fill="${theme.secondary}">Longest streak highlighted</text>`;

  const panelX = 918;
  const firstDate = weeks[0]?.contributionDays?.[0]?.date;
  const lastDate = weeks[weeks.length - 1]?.contributionDays?.slice(-1)?.[0]?.date;

  const totalRange = firstDate && lastDate ? `${formatShortDate(firstDate)} – ${formatShortDate(lastDate)}` : 'Past 12 months';
  const curRange = curStreak.length > 0 ? `${formatShortDate(curStreak.start)} – ${formatShortDate(curStreak.end)}` : 'No active streak';
  const longRange = longStreak.length > 0 ? `${formatShortDate(longStreak.start)} – ${formatShortDate(longStreak.end)}` : 'No streak recorded';

  const statBlocks = [
    { label: 'TOTAL CONTRIBUTIONS', value: formatNumber(totalContribs), sub: totalRange },
    { label: 'CURRENT STREAK', value: `${curStreak.length} days`, sub: curRange },
    { label: 'LONGEST STREAK', value: `${longStreak.length} days`, sub: longRange }
  ];

  let rightPanel = `<line x1="${panelX - 24}" y1="74" x2="${panelX - 24}" y2="${H - 26}" stroke="${theme.border}" stroke-width="1"/>`;
  let textForFont = `$ git log --since="1 year ago" Sample data Less More Longest streak highlighted ${months.join('')}`;

  statBlocks.forEach((b, i) => {
    const y = 86 + i * 64;
    textForFont += `${b.label}${b.value}${b.sub}`;
    const delay = (0.4 + i * 0.25).toFixed(2);
    rightPanel += `
    <g class="streak-meta" style="animation-delay:${delay}s">
      <text x="${panelX}" y="${y + 8}" font-size="11" font-weight="700" fill="${theme.secondary}">${esc(b.label)}</text>
      <text x="${panelX}" y="${y + 32}" font-size="22" font-weight="700" fill="${i === 2 ? (mode === 'dark' ? sq[4] : sq[3]) : theme.text}">${esc(b.value)}</text>
      <text x="${panelX}" y="${y + 49}" font-size="11" fill="${theme.secondary}">${esc(b.sub)}</text>
    </g>`;
  });

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .cal-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: cal-in 14s ease-out infinite both;
  }
  .streak-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: streak-pop 14s ease-out infinite both;
  }
  .streak-meta {
    animation: smeta-in 14s ease-out infinite both;
  }
}
@keyframes cal-in {
  0% { opacity: 0; transform: scale(0.35); }
  6% { opacity: 1; transform: scale(1); }
  85% { opacity: 1; transform: scale(1); }
  93%, 100% { opacity: 0; transform: scale(0.35); }
}
@keyframes streak-pop {
  0%, 3% { opacity: 0; transform: scale(0.5); }
  8% { opacity: 1; transform: scale(1.18); }
  12% { opacity: 1; transform: scale(1); }
  85% { opacity: 1; transform: scale(1); }
  93%, 100% { opacity: 0; transform: scale(0.5); }
}
@keyframes smeta-in {
  0% { opacity: 0; transform: translateX(10px); }
  8% { opacity: 1; transform: translateX(0); }
  85% { opacity: 1; transform: translateX(0); }
  93%, 100% { opacity: 0; transform: translateX(6px); }
}`;

  const body = `
  <text x="36" y="42" font-size="15" font-weight="700" fill="${theme.text}">$ git log --since="1 year ago"</text>
  ${sampleBadge(W, theme, isSample)}
  <line x1="36" y1="56" x2="${W - 36}" y2="56" stroke="${theme.border}" stroke-width="1"/>
  ${monthLabels}
  ${calMarkup}
  ${legendSwatches}
  ${rightPanel}`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Contribution Graph and Streak',
    theme,
    style,
    body,
    textForFont
  });
}

// CARD 7A: Projects Heading ($ ls projects/) (1280x68)
async function renderProjectsHeadingCard(theme, isSample) {
  const W = 1280;
  const H = 68;
  const sq = theme.squares;

  const count = 20;
  const sqSize = 14;
  const sqGap = 6;
  const rightMargin = isSample ? 132 : 36;
  const startX = W - rightMargin - (count * (sqSize + sqGap) - sqGap);

  let barMarkup = '';
  for (let i = 0; i < count; i++) {
    const x = startX + i * (sqSize + sqGap);
    const shade = sq[1 + (i % 4)];
    const delay = (i * 0.07).toFixed(2);
    barMarkup += `<rect class="ph-sq" x="${x}" y="27" width="${sqSize}" height="${sqSize}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`;
  }

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .ph-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: ph-wave 10s ease-in-out infinite both;
  }
}
@keyframes ph-wave {
  0% { opacity: 0.15; transform: scale(0.45); }
  10% { opacity: 1; transform: scale(1); }
  82% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0.15; transform: scale(0.45); }
}`;

  const body = `
  <text x="36" y="40" font-size="16" font-weight="700" fill="${theme.text}">$ ls projects/</text>
  ${barMarkup}
  ${sampleBadge(W, theme, isSample)}`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Projects Heading',
    theme,
    style,
    body,
    textForFont: '$ ls projects/ Sample data'
  });
}

// CARD 7B: Single Project Card (630x218, half width)
async function renderProjectCard(project, index, theme, mode) {
  const W = 630;
  const H = 218;
  const sq = theme.squares;
  const accent = mode === 'dark' ? sq[4] : sq[3];

  const title = truncate(project.name, 34);
  const descLines = wrapLines(project.description || 'Public repository on GitHub.', 56, 2);
  const tags = (project.tags || []).slice(0, 3);
  const lang = project.language || 'Code';
  const stars = project.stars > 0 ? `★ ${formatNumber(project.stars)}` : '';

  let textForFont = `${title}${descLines.join('')}${tags.join('')}${lang}${stars}↗`;

  let decoSq = '';
  for (let i = 0; i < 4; i++) {
    const delay = (0.1 + i * 0.08).toFixed(2);
    decoSq += `<rect class="p-sq" x="${W - 88 + i * 16}" y="28" width="11" height="11" rx="2.5" fill="${sq[i + 1]}" style="animation-delay:${delay}s"/>`;
  }

  let tagsMarkup = '';
  let tagX = 28;
  tags.forEach((t, ti) => {
    const label = truncate(t, 16);
    const pillW = Math.max(54, label.length * 7.4 + 20);
    const delay = (0.55 + ti * 0.12).toFixed(2);
    tagsMarkup += `
    <g class="p-item" style="animation-delay:${delay}s">
      <rect x="${tagX}" y="132" width="${pillW.toFixed(0)}" height="24" rx="5" fill="${sq[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${(tagX + pillW / 2).toFixed(1)}" y="148" text-anchor="middle" font-size="11.5" font-weight="700" fill="${theme.secondary}">${esc(label)}</text>
    </g>`;
    tagX += pillW + 8;
  });

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .p-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: p-sq-in 11s ease-out infinite both;
  }
  .p-item {
    animation: p-fade 11s ease-out infinite both;
  }
}
@keyframes p-sq-in {
  0% { opacity: 0; transform: scale(0.35); }
  8% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0; transform: scale(0.35); }
}
@keyframes p-fade {
  0% { opacity: 0; transform: translateY(6px); }
  9% { opacity: 1; transform: translateY(0); }
  84% { opacity: 1; transform: translateY(0); }
  92%, 100% { opacity: 0; transform: translateY(4px); }
}`;

  const baseDelay = (index * 0.12).toFixed(2);
  const body = `
  ${decoSq}
  <g class="p-item" style="animation-delay:${baseDelay}s">
    <rect x="28" y="28" width="12" height="12" rx="2.5" fill="${accent}"/>
    <text x="50" y="40" font-size="17" font-weight="700" fill="${theme.text}">${esc(title)}</text>
  </g>
  <g class="p-item" style="animation-delay:${(index * 0.12 + 0.25).toFixed(2)}s">
    ${descLines.map((line, li) => `<text x="28" y="${78 + li * 22}" font-size="13.5" fill="${theme.secondary}">${esc(line)}</text>`).join('')}
  </g>
  ${tagsMarkup}
  <g class="p-item" style="animation-delay:${(index * 0.12 + 0.75).toFixed(2)}s">
    <rect x="28" y="180" width="11" height="11" rx="2.5" fill="${accent}"/>
    <text x="47" y="190" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(lang)}</text>
    ${stars ? `<text x="${W - 28}" y="190" text-anchor="end" font-size="12.5" font-weight="700" fill="${theme.secondary}">${esc(stars)}</text>` : ''}
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Project: ${project.name}`,
    theme,
    style,
    body,
    textForFont
  });
}

// CARD 8: Link Button Card (width scales to link count: 1280 / 630 / 416 / 305)
async function renderLinkCard(link, index, totalLinks, theme, mode) {
  const widthMap = { 1: 1280, 2: 630, 3: 416, 4: 305 };
  const W = widthMap[totalLinks] || 305;
  const H = 82;
  const sq = theme.squares;
  const accent = mode === 'dark' ? sq[4] : sq[3];

  const label = truncate(link.label || link.url, totalLinks === 1 ? 64 : totalLinks === 2 ? 36 : 22);
  const fontSize = totalLinks >= 3 ? 13.5 : 16;
  const charW = fontSize * 0.61;
  const iconSize = 24;
  const gap = 12;
  const groupW = iconSize + gap + label.length * charW;
  const startX = Math.max(24, (W - groupW) / 2);

  const decoLeft = `
    <rect class="lk-sq" x="24" y="34" width="10" height="10" rx="2.5" fill="${sq[2]}" style="animation-delay:0.15s"/>
    <rect class="lk-sq" x="40" y="34" width="10" height="10" rx="2.5" fill="${sq[3]}" style="animation-delay:0.25s"/>`;
  const decoRight = `
    <rect class="lk-sq" x="${W - 50}" y="34" width="10" height="10" rx="2.5" fill="${sq[3]}" style="animation-delay:0.25s"/>
    <rect class="lk-sq" x="${W - 34}" y="34" width="10" height="10" rx="2.5" fill="${sq[2]}" style="animation-delay:0.15s"/>`;

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .lk-main {
    transform-box: fill-box;
    transform-origin: center;
    animation: lk-pop 10s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
  }
  .lk-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: lk-sq-pop 10s ease-out infinite both;
  }
}
@keyframes lk-pop {
  0% { opacity: 0; transform: scale(0.92); }
  10% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  93%, 100% { opacity: 0; transform: scale(0.94); }
}
@keyframes lk-sq-pop {
  0% { opacity: 0; transform: scale(0.3); }
  10% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  93%, 100% { opacity: 0; transform: scale(0.3); }
}`;

  const body = `
  ${totalLinks <= 2 ? decoLeft + decoRight : ''}
  <g class="lk-main" style="animation-delay:${(index * 0.14).toFixed(2)}s">
    ${renderIconMarkup(link.icon || link.id || 'gmail', startX, (H - iconSize) / 2, iconSize, accent)}
    <text x="${(startX + iconSize + gap).toFixed(1)}" y="${H / 2 + 5.5}" font-size="${fontSize}" font-weight="700" fill="${theme.text}">${esc(label)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Contact via ${link.id || 'Link'}: ${label}`,
    theme,
    style,
    body,
    textForFont: label
  });
}

// CARD 9: Footer (1280x124)
async function renderFooterCard(config, theme) {
  const W = 1280;
  const H = 124;
  const sq = theme.squares;
  const cmd = config.footer?.command || '$ git push origin main';
  const tagline = config.footer?.tagline || 'Engineering the future, one commit at a time.';

  const count = 48;
  const padX = 36;
  const gap = 5;
  const sqW = ((W - padX * 2 - gap * (count - 1)) / count).toFixed(2);
  const sqH = 14;
  const barY = 54;

  let barBg = '';
  let barLit = '';
  for (let i = 0; i < count; i++) {
    const x = (padX + i * (Number(sqW) + gap)).toFixed(2);
    const shadeIdx = Math.min(4, 1 + Math.floor((i / count) * 4));
    const delay = (0.15 + i * 0.045).toFixed(2);
    barBg += `<rect x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${sq[0]}"/>`;
    barLit += `<rect class="ft-sq" x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${sq[shadeIdx]}" style="animation-delay:${delay}s"/>`;
  }

  const style = `
@media (prefers-reduced-motion: no-preference) {
  .ft-sq {
    transform-box: fill-box;
    transform-origin: center;
    animation: ft-fill 11s ease-out infinite both;
  }
  .ft-tag {
    animation: ft-text 11s ease-out infinite both;
  }
}
@keyframes ft-fill {
  0% { opacity: 0; transform: scale(0.35); }
  5% { opacity: 1; transform: scale(1); }
  84% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0; transform: scale(0.35); }
}
@keyframes ft-text {
  0%, 18% { opacity: 0; transform: translateY(5px); }
  26% { opacity: 1; transform: translateY(0); }
  84% { opacity: 1; transform: translateY(0); }
  92%, 100% { opacity: 0; transform: translateY(3px); }
}`;

  const body = `
  <text x="36" y="38" font-size="14.5" font-weight="700" fill="${theme.text}">${esc(cmd)}</text>
  ${barBg}
  ${barLit}
  <text class="ft-tag" x="${W / 2}" y="98" text-anchor="middle" font-size="13.5" font-weight="400" fill="${theme.secondary}">${esc(tagline)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    title: tagline,
    theme,
    style,
    body,
    textForFont: `${cmd}${tagline}`
  });
}

// 9. SVG Validator (ensures valid XML & GitHub SVG rules)
function validateSvg(filename, svg) {
  const errors = [];
  if (!svg.startsWith('<?xml') || !svg.includes('<svg ')) errors.push('Missing XML/SVG root');
  if (!svg.trimEnd().endsWith('</svg>')) errors.push('Missing closing </svg>');
  if (/<script[\s>]/i.test(svg)) errors.push('Contains forbidden <script>');
  if (/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg)) errors.push('Contains external URL');
  if (!svg.includes('data:font/woff2;base64,')) errors.push('Missing embedded base64 WOFF2 font');
  if (!svg.includes('prefers-reduced-motion')) errors.push('Missing prefers-reduced-motion rule');
  if (/&(?!amp;|lt;|gt;|quot;|#39;|#\d+;|#x[0-9a-fA-F]+;)/.test(svg)) {
    errors.push('Contains unescaped ampersand (&)');
  }
  if (errors.length > 0) {
    throw new Error(`SVG validation failed for ${filename}: ${errors.join('; ')}`);
  }
}

// 10. README.md Builder (<picture> light/dark switching)
function pictureTag(baseName, alt, widthPct) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${baseName}-light.svg" width="${widthPct}"></picture>`;
}

function buildReadme(config, projects, links) {
  const lines = [];
  lines.push(`<p align="center">${pictureTag('header', `${config.name} — ${config.role}`, '100%')}</p>`);
  lines.push(`<p align="center">${pictureTag('commits', 'Recent public Git commits', '100%')}</p>`);
  lines.push(`<p align="center">${pictureTag('stack', 'Core stack and GitHub languages', '100%')}</p>`);
  lines.push(
    `<p align="center">${pictureTag('stats', 'GitHub statistics', '49%')} ${pictureTag('languages', 'Language breakdown', '49%')}</p>`
  );
  lines.push(`<p align="center">${pictureTag('streak', 'Contribution calendar and streak', '100%')}</p>`);

  if (projects.length > 0) {
    lines.push(`<p align="center">${pictureTag('projects-header', 'Projects section header', '100%')}</p>`);
    for (let i = 0; i < projects.length; i += 2) {
      const pair = projects.slice(i, i + 2);
      const html = pair
        .map((p, offset) => {
          const idx = i + offset;
          const alt = `${p.name} — ${p.description || 'GitHub repository'}`;
          return `<a href="${esc(p.url)}">${pictureTag(`project-${idx}`, alt, '49%')}</a>`;
        })
        .join(' ');
      lines.push(`<p align="center">${html}</p>`);
    }
  }

  if (links.length > 0) {
    const pctMap = { 1: '100%', 2: '49%', 3: '32%', 4: '23%' };
    const wPct = pctMap[links.length] || '23%';
    const html = links
      .map((l, idx) => `<a href="${esc(l.url)}">${pictureTag(`link-${idx}`, `${l.id || 'Contact'}: ${l.label}`, wPct)}</a>`)
      .join(' ');
    lines.push(`<p align="center">${html}</p>`);
  }

  lines.push(`<p align="center">${pictureTag('footer', config.footer?.tagline || 'Footer', '100%')}</p>`);
  return `${lines.join('\n\n')}\n`;
}

// 11. Main Execution
async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data = null;
  let isSample = false;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  } catch {
    data = buildSampleData(config.username);
    isSample = true;
    console.log('No profile/data/github.json found — rendering with sample data.');
  }

  const projects = (config.projects && config.projects.length > 0 ? config.projects : data.projects || []).slice(0, 4);
  const projectsIsSample = isSample && (!config.projects || config.projects.length === 0);
  const links = (config.links || []).slice(0, 4);

  const avatarGrid = await readAvatarMatrix(config.photo);

  await fs.rm(CARDS_DIR, { recursive: true, force: true });
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  const writeCard = async (name, svg) => {
    validateSvg(name, svg);
    await fs.writeFile(path.join(CARDS_DIR, name), svg, 'utf8');
    outputs.push(name);
  };

  for (const mode of ['light', 'dark']) {
    const theme = config.colors[mode];

    await writeCard(`header-${mode}.svg`, await renderHeaderCard(config, theme, mode, avatarGrid));
    await writeCard(`commits-${mode}.svg`, await renderCommitsCard(data, theme, mode, isSample));
    await writeCard(`stack-${mode}.svg`, await renderStackCard(config, data, theme, mode, isSample));
    await writeCard(`stats-${mode}.svg`, await renderStatsCard(data, theme, mode, isSample));
    await writeCard(`languages-${mode}.svg`, await renderLanguagesCard(data, theme, mode, isSample));
    await writeCard(`streak-${mode}.svg`, await renderStreakCard(data, theme, mode, isSample));

    if (projects.length > 0) {
      await writeCard(`projects-header-${mode}.svg`, await renderProjectsHeadingCard(theme, projectsIsSample));
      for (let i = 0; i < projects.length; i++) {
        await writeCard(`project-${i}-${mode}.svg`, await renderProjectCard(projects[i], i, theme, mode));
      }
    }

    for (let i = 0; i < links.length; i++) {
      await writeCard(`link-${i}-${mode}.svg`, await renderLinkCard(links[i], i, links.length, theme, mode));
    }

    await writeCard(`footer-${mode}.svg`, await renderFooterCard(config, theme));
  }

  const readme = buildReadme(config, projects, links);
  await fs.writeFile(README_PATH, readme, 'utf8');

  console.log(`Rendered & validated ${outputs.length} SVGs in profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
