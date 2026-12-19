import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'public', 'ogp');
const FONT_CACHE_DIR = path.join(ROOT_DIR, 'node_modules', '.cache', 'genz-ogp-fonts');

const FONT_SOURCES = [
  {
    filename: 'DelaGothicOne-Regular.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/delagothicone/DelaGothicOne-Regular.ttf',
  },
  {
    filename: 'ZenMaruGothic-Black.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/zenmarugothic/ZenMaruGothic-Black.ttf',
  },
  {
    filename: 'ZenMaruGothic-Bold.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/zenmarugothic/ZenMaruGothic-Bold.ttf',
  },
  {
    filename: 'JetBrainsMono-ExtraBold.ttf',
    url: 'https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/fonts/ttf/JetBrainsMono-ExtraBold.ttf',
  },
];

async function ensureFonts() {
  await fs.mkdir(FONT_CACHE_DIR, { recursive: true });
  const fontFiles = [];
  for (const font of FONT_SOURCES) {
    const localPath = path.join(FONT_CACHE_DIR, font.filename);
    try {
      const stat = await fs.stat(localPath);
      if (stat.size > 10_000) {
        fontFiles.push(localPath);
        continue;
      }
    } catch {
      // Download below
    }
    const res = await fetch(font.url);
    if (!res.ok) {
      throw new Error(`Failed to download font ${font.filename}: HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await fs.writeFile(localPath, buf);
    fontFiles.push(localPath);
  }
  return fontFiles;
}

/**
 * src/data/archetypes.ts と src/utils/archetypeSvg.ts を直接バンドル読み込みし、
 * 型定義・キャラSVGの重複をゼロに保つ
 */
async function loadAppModules() {
  const result = await esbuild.build({
    stdin: {
      contents: `
        export { GENZ_ARCHETYPES } from './src/data/archetypes';
        export { buildArchetypeSvgString } from './src/utils/archetypeSvg';
      `,
      resolveDir: ROOT_DIR,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
  });
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', result.outputFiles[0].text);
  fn(
    () => {
      throw new Error('Unexpected runtime require inside archetype modules');
    },
    mod,
    mod.exports
  );
  return mod.exports;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function charVisualUnits(ch) {
  if (/[\u0020-\u007E]/.test(ch)) {
    if (/[ilI1.,!|]/.test(ch)) return 0.42;
    if (/[MW@#%&]/.test(ch)) return 0.78;
    return 0.58;
  }
  if (/[「」『』（）・、。]/.test(ch)) return 0.88;
  return 1.0;
}

function measureVisualUnits(str) {
  let total = 0;
  for (const ch of Array.from(str)) total += charVisualUnits(ch);
  return total;
}

function srgbToLinear(c) {
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function pickReadableTextColor(hex) {
  const clean = hex.replace('#', '');
  const r = srgbToLinear(parseInt(clean.slice(0, 2), 16) / 255);
  const g = srgbToLinear(parseInt(clean.slice(2, 4), 16) / 255);
  const b = srgbToLinear(parseInt(clean.slice(4, 6), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.36 ? '#121A18' : '#FFFFFF';
}

const jaWordSegmenter = new Intl.Segmenter('ja', { granularity: 'word' });

function wrapJapaneseLines(text, maxUnitsPerLine = 21.5) {
  const total = measureVisualUnits(text);
  if (total <= maxUnitsPerLine) return [text];

  // 日本語単語境界でチャンク化し、文節の切れ目（助詞・句読点・記号の後）を優先して2行に美しく折り返す
  const rawTokens = Array.from(jaWordSegmenter.segment(text), (s) => s.segment);
  const attachToPrev = new Set([
    '。', '、', '！', '？', '」', '』', '）', '…', '・',
    'を', 'が', 'は', 'に', 'で', 'も', 'の', 'と', 'へ', 'や', 'から', 'まで', 'より', 'だけ', 'って', 'なら',
  ]);
  const chunks = [];
  for (const tok of rawTokens) {
    const prev = chunks[chunks.length - 1] ?? '';
    const isKatakanaJoin = /[\u30A1-\u30FAー]$/.test(prev) && /^[\u30A1-\u30FAー]/.test(tok);
    if (
      chunks.length > 0 &&
      (isKatakanaJoin || attachToPrev.has(tok) || /^[っッゃゅょー、。！？）」』…]+$/.test(tok))
    ) {
      chunks[chunks.length - 1] += tok;
    } else if (chunks.length > 0 && prev === '「') {
      chunks[chunks.length - 1] += tok;
    } else {
      chunks.push(tok);
    }
  }

  let bestBreak = -1;
  let bestScore = Infinity;
  let prefix = '';
  for (let i = 0; i < chunks.length - 1; i++) {
    prefix += chunks[i];
    const line1 = prefix;
    const line2 = chunks.slice(i + 1).join('');
    const u1 = measureVisualUnits(line1);
    const u2 = measureVisualUnits(line2);
    if (u1 <= maxUnitsPerLine && u2 <= maxUnitsPerLine) {
      // 前半と後半のバランス＋文節末（助詞・句読点）を優遇
      const balancePenalty = Math.abs(u1 - u2);
      const endsNatural = /[をがはにでものと、！？…」』…]$/.test(line1) ? -2.2 : 0;
      const score = balancePenalty + endsNatural;
      if (score < bestScore) {
        bestScore = score;
        bestBreak = i;
      }
    }
  }

  if (bestBreak >= 0) {
    return [chunks.slice(0, bestBreak + 1).join(''), chunks.slice(bestBreak + 1).join('')];
  }

  // フォールバック：文字単位で最大幅内に収める
  const chars = Array.from(text);
  let line1 = '';
  let u = 0;
  for (let i = 0; i < chars.length; i++) {
    const cu = charVisualUnits(chars[i]);
    if (u + cu > maxUnitsPerLine && line1.length > 0) {
      return [line1, chars.slice(i).join('')];
    }
    line1 += chars[i];
    u += cu;
  }
  return [text];
}

function buildGridLinesSvg() {
  const verticals = [];
  const horizontals = [];
  for (let x = 0; x <= 1200; x += 40) {
    verticals.push(`<line x1="${x}" y1="0" x2="${x}" y2="630" stroke="#D8ECE3" stroke-width="1.2"/>`);
  }
  for (let y = 0; y <= 630; y += 40) {
    horizontals.push(`<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="#D8ECE3" stroke-width="1.2"/>`);
  }
  return verticals.join('') + horizontals.join('');
}

function nestArchetypeSvg(rawSvg, x, y, size) {
  return rawSvg.replace(
    /<svg[^>]*>/,
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 240 240">`
  );
}

function buildOgpCardSvg(archetype, buildArchetypeSvgString) {
  const avatarSvg = nestArchetypeSvg(buildArchetypeSvgString(archetype, 'auto'), 84, 158, 368);
  const badgeTextColor = pickReadableTextColor(archetype.primaryColor);
  const nameUnits = measureVisualUnits(archetype.name);
  const nameFontSize = Math.max(40, Math.min(58, Math.floor(575 / Math.max(8, nameUnits))));
  const nameEstWidth = Math.min(606, Math.round(nameUnits * nameFontSize * 1.02));

  const taglineFormatted = archetype.tagline.startsWith('「')
    ? archetype.tagline
    : `「${archetype.tagline}」`;
  const taglineLines = wrapJapaneseLines(taglineFormatted, 21.2);
  const taglineFontSize = taglineLines.some((l) => measureVisualUnits(l) > 19.8) ? 23.5 : 25;

  const limitedLabel = archetype.isLimited && archetype.limitedBadge ? archetype.limitedBadge : null;
  const limitedPillWidth = limitedLabel
    ? Math.max(162, Math.round(measureVisualUnits(limitedLabel) * 20 + 64))
    : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <clipPath id="card-clip">
      <rect x="46" y="38" width="1108" height="550" rx="38"/>
    </clipPath>
    <clipPath id="tagline-clip">
      <rect x="494" y="340" width="620" height="114" rx="20"/>
    </clipPath>
    <linearGradient id="accent-bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${archetype.primaryColor}"/>
      <stop offset="100%" stop-color="${archetype.accentColor}"/>
    </linearGradient>
  </defs>

  <!-- Mint Grid Background matching public/ogp.png -->
  <rect width="1200" height="630" fill="#F2F9F6"/>
  ${buildGridLinesSvg()}

  <!-- Subtle Watermark Keywords on Outer Canvas -->
  <text x="26" y="46" font-family="Dela Gothic One" font-size="38" fill="#4ADEAA" fill-opacity="0.22">ドパガキ</text>
  <text x="1174" y="48" text-anchor="end" font-family="Dela Gothic One" font-size="38" fill="#FF3B8D" fill-opacity="0.22">〇〇すぎて滅</text>
  <text x="26" y="616" font-family="Dela Gothic One" font-size="34" fill="#121A18" fill-opacity="0.14">フレネミー</text>
  <text x="1174" y="616" text-anchor="end" font-family="Dela Gothic One" font-size="34" fill="#4ADEAA" fill-opacity="0.22">もっちゅりん</text>

  <!-- Neo-Brutalist Hard Drop Shadow -->
  <rect x="60" y="52" width="1108" height="550" rx="38" fill="#121A18"/>

  <!-- Main Card Body -->
  <g clip-path="url(#card-clip)">
    <rect x="46" y="38" width="1108" height="550" fill="#FFFFFF"/>

    <!-- Top Dark Brand Header Bar -->
    <rect x="46" y="38" width="1108" height="84" fill="#121A18"/>
    <rect x="46" y="122" width="1108" height="9" fill="url(#accent-bar)"/>

    <!-- Brand Site Title -->
    <text x="86" y="94" font-family="Dela Gothic One" font-size="34" fill="#FF3B8D">#</text>
    <text x="122" y="94" font-family="Dela Gothic One" font-size="34" fill="#FFFFFF">Z世代検定</text>
    <text x="314" y="94" font-family="Dela Gothic One" font-size="34" fill="#4ADEAA">2026</text>

    <!-- Header Right Badge -->
    <rect x="864" y="57" width="252" height="44" rx="22" fill="#1F2E2A" stroke="#4ADEAA" stroke-width="2.5"/>
    <text x="990" y="86" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="20" fill="#E6FAF3">全24タイプ診断結果</text>

    <!-- Soft Decorative Corner Glow -->
    <circle cx="1110" cy="548" r="110" fill="${archetype.accentColor}" fill-opacity="0.16"/>
    <circle cx="104" cy="546" r="78" fill="${archetype.primaryColor}" fill-opacity="0.09"/>

    <!-- LEFT: Character Illustration with Hard Neo-Shadow -->
    <rect x="96" y="170" width="368" height="368" rx="48" fill="#121A18"/>
    ${avatarSvg}

    <!-- RIGHT: Type Code Pill + Optional Limited Pill -->
    <rect x="498" y="168" width="194" height="48" rx="24" fill="#121A18"/>
    <rect x="494" y="164" width="194" height="48" rx="24" fill="${archetype.primaryColor}" stroke="#121A18" stroke-width="4"/>
    <text x="591" y="196" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="23" fill="${badgeTextColor}">TYPE: ${escapeXml(archetype.code)}</text>

    ${
      limitedLabel
        ? `
    <rect x="706" y="168" width="${limitedPillWidth}" height="48" rx="24" fill="#121A18"/>
    <rect x="702" y="164" width="${limitedPillWidth}" height="48" rx="24" fill="#FDE68A" stroke="#121A18" stroke-width="4"/>
    <polygon points="728,176 731,184 739,187 731,190 728,198 725,190 717,187 725,184" fill="#121A18"/>
    <text x="${746 + (limitedPillWidth - 52) / 2}" y="196" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="20" fill="#121A18">${escapeXml(limitedLabel)}</text>
    `
        : `
    <rect x="704" y="164" width="212" height="48" rx="24" fill="#E6FAF3" stroke="#121A18" stroke-width="3.5"/>
    <text x="810" y="195" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="19" fill="#047857">2026年トレンド診断</text>
    `
    }

    <!-- Archetype Name + Pop Highlight Marker Bar -->
    <rect x="494" y="294" width="${nameEstWidth}" height="18" rx="9" fill="${archetype.accentColor}" fill-opacity="0.72"/>
    <text x="494" y="302" font-family="Dela Gothic One" font-size="${nameFontSize}" fill="#121A18">${escapeXml(archetype.name)}</text>

    <!-- Catchphrase / Tagline Panel -->
    <g clip-path="url(#tagline-clip)">
      <rect x="494" y="340" width="620" height="114" fill="#F4FAF7"/>
      <rect x="494" y="340" width="16" height="114" fill="${archetype.primaryColor}"/>
    </g>
    <rect x="494" y="340" width="620" height="114" rx="20" fill="none" stroke="#121A18" stroke-width="4"/>
    ${
      taglineLines.length === 1
        ? `<text x="528" y="406" font-family="Zen Maru Gothic" font-weight="900" font-size="${taglineFontSize}" fill="#121A18">${escapeXml(taglineLines[0])}</text>`
        : `<text x="528" y="386" font-family="Zen Maru Gothic" font-weight="900" font-size="${taglineFontSize}" fill="#121A18">${escapeXml(taglineLines[0])}</text>
           <text x="528" y="426" font-family="Zen Maru Gothic" font-weight="900" font-size="${taglineFontSize}" fill="#121A18">${escapeXml(taglineLines[1])}</text>`
    }

    <!-- Bottom CTA Pill + Brand Signature -->
    <rect x="498" y="482" width="388" height="54" rx="27" fill="#121A18"/>
    <rect x="494" y="478" width="388" height="54" rx="27" fill="#4ADEAA" stroke="#121A18" stroke-width="4"/>
    <text x="676" y="513" text-anchor="middle" font-family="Zen Maru Gothic" font-weight="900" font-size="22" fill="#121A18">あなたは何タイプ？ 無料で診断</text>
    <path d="M846 497 L860 505 L846 513" fill="none" stroke="#121A18" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>

    <text x="1114" y="514" text-anchor="end" font-family="JetBrains Mono" font-weight="800" font-size="16" fill="#4A5B55">GEN-Z KENTEI // 2026</text>
  </g>

  <!-- Crisp Outer Card Border (drawn on top so clip edge is razor-clean) -->
  <rect x="46" y="38" width="1108" height="550" rx="38" fill="none" stroke="#121A18" stroke-width="7"/>
</svg>`;
}

async function main() {
  const [fontFiles, { GENZ_ARCHETYPES, buildArchetypeSvgString }] = await Promise.all([
    ensureFonts(),
    loadAppModules(),
  ]);

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const generated = [];
  for (const arch of GENZ_ARCHETYPES) {
    const svg = buildOgpCardSvg(arch, buildArchetypeSvgString);
    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: 1200 },
      font: {
        fontFiles,
        loadSystemFonts: false,
        defaultFontFamily: 'Zen Maru Gothic',
        sansSerifFamily: 'Zen Maru Gothic',
        monospaceFamily: 'JetBrains Mono',
      },
    });
    const pngData = resvg.render();
    const pngBuffer = pngData.asPng();
    const outPath = path.join(OUTPUT_DIR, `${arch.code}.png`);
    await fs.writeFile(outPath, pngBuffer);
    generated.push({ code: arch.code, sizeKb: (pngBuffer.length / 1024).toFixed(1) });
  }

  console.log(`Generated ${generated.length} OGP PNGs in ${path.relative(ROOT_DIR, OUTPUT_DIR)}/:`);
  console.log(generated.map((g) => `  ${g.code}.png (${g.sizeKb} KB)`).join('\n'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
