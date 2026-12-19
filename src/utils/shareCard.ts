import QRCode from 'qrcode';
import { AXES } from '../data/rankings';
import { findArchetypeByCode, GenZArchetype } from '../data/archetypes';
import { TrendCard } from '../data/cards';
import { buildArchetypeSvgDataUrl } from './archetypeSvg';
import { AvatarStyleMode } from './storage';
import { getSiteBaseUrl, getSiteDisplayUrl } from './siteUrl';
import { getLicenseStamp, getLicenseTheme } from '../data/licenseThemes';
import { buildChallengeUrl, ChallengeData, DiagnosisResult, LicenseTier, MODE_LABELS } from './scoring';

export interface RenderedCardAsset {
  blob: Blob;
  objectUrl: string;
  file: File;
}

/**
 * 装着アニメーションのハイライト枠をCanvas描画位置と0.0pxズレなく同期するための単一座標定義
 */
const LICENSE_W = 1200;
const LICENSE_H = 675;
const LICENSE_STICKER_RECT = { x: 80, y: 382, w: 258, h: 54 } as const;
const STORY_W = 1080;
const STORY_H = 1920;
const STORY_STICKER_RECT = { x: 260, y: 786, w: 560, h: 62 } as const;

export const LICENSE_STICKER_PCT = {
  left: `${((LICENSE_STICKER_RECT.x / LICENSE_W) * 100).toFixed(2)}%`,
  top: `${((LICENSE_STICKER_RECT.y / LICENSE_H) * 100).toFixed(2)}%`,
  width: `${((LICENSE_STICKER_RECT.w / LICENSE_W) * 100).toFixed(2)}%`,
  height: `${((LICENSE_STICKER_RECT.h / LICENSE_H) * 100).toFixed(2)}%`,
};

export const STORY_STICKER_PCT = {
  left: `${((STORY_STICKER_RECT.x / STORY_W) * 100).toFixed(2)}%`,
  top: `${((STORY_STICKER_RECT.y / STORY_H) * 100).toFixed(2)}%`,
  width: `${((STORY_STICKER_RECT.w / STORY_W) * 100).toFixed(2)}%`,
  height: `${((STORY_STICKER_RECT.h / STORY_H) * 100).toFixed(2)}%`,
};

/**
 * 半径を必ず Math.min(r, w/2, h/2) でクランプした安全な角丸矩形
 * （旧版で r=999 が高さの半分を超えて巨大な弧・黒い星形を描画していたバグを根本修正）
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const cr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.arcTo(x + w, y, x + w, y + h, cr);
  ctx.arcTo(x + w, y + h, x, y + h, cr);
  ctx.arcTo(x, y + h, x, y, cr);
  ctx.arcTo(x, y, x + w, y, cr);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatTagline(text: string): string {
  const trimmed = text.trim();
  return trimmed.startsWith('「') ? trimmed : `「${trimmed}」`;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  weight: string,
  family: string
) {
  let size = baseSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillText(text, x, y, maxWidth);
}

/**
 * ステッカー用：1行で入らなければ自動で2行に綺麗に折り返し、長いカード名でも文字が隠れず全文表示！
 */
function drawTwoLineStickerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  maxWidth: number,
  family: string
) {
  // First try clean single line (15px -> 12.5px)
  for (let size = 15; size >= 12.5; size -= 0.5) {
    ctx.font = `900 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      ctx.fillText(text, x, centerY + size * 0.35);
      return;
    }
  }
  // Wrap cleanly into 2 balanced lines (12px -> 10px) so ZERO characters get hidden!
  for (let size = 12; size >= 9.5; size -= 0.5) {
    ctx.font = `900 ${size}px ${family}`;
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= 2) {
      const lineGap = size + 3;
      ctx.fillText(lines[0], x, centerY - lineGap / 2 + size * 0.34);
      if (lines[1]) {
        ctx.fillText(lines[1], x, centerY + lineGap / 2 + size * 0.34);
      }
      return;
    }
  }
  // Ultra-long fallback (still 2 lines, trimmed cleanly)
  ctx.font = `900 9.5px ${family}`;
  const lines = wrapText(ctx, text, maxWidth);
  ctx.fillText(lines[0], x, centerY - 5.5 + 3.2);
  ctx.fillText(lines.slice(1).join('').slice(0, 16), x, centerY + 6.5 + 3.2, maxWidth);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * 実際にスマホカメラで読み取れる本物のQRコードをCanvasへ描画
 */
function drawQrCode(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const pad = 6;
    const cell = (size - pad * 2) / count;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, y, size, size, 10);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#141414';
    ctx.stroke();

    ctx.fillStyle = '#141414';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          ctx.fillRect(x + pad + col * cell, y + pad + row * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    ctx.restore();
  } catch {
    // Graceful skip if QR encoding fails
  }
}

function getShortShareDisplayUrl(): string {
  return getSiteDisplayUrl().slice(0, 34);
}

/**
 * 本物の証明写真 × ストリートID風ポートレート描画（安っぽい丸顔クリップアートを卒業！）
 * - ユーザーが自分のX/インスタ写真などを選んだ場合はそのまま証明写真枠へ綺麗にフィット
 * - 未設定時は、証明写真スタジオ風の高さ目盛り＋ミニマルなエディトリアルシルエット＆属性ギアを描画
 */
function drawIdPhotoPortrait(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  archetype: GenZArchetype,
  customImg: HTMLImageElement | null = null
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();

  if (customImg) {
    drawCoverImage(ctx, customImg, x, y, w, h);
    // Subtle photographic gloss in upper-left
    const gloss = ctx.createLinearGradient(x, y, x + w * 0.6, y + h * 0.5);
    gloss.addColorStop(0, 'rgba(255,255,255,0.18)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(x, y, w, h);
  } else {
    // 1. Real Japanese ID-photo booth studio backdrop (clean tinted sky/mint gradient)
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    if (archetype.group === 'god') {
      bg.addColorStop(0, '#B9F5E3');
      bg.addColorStop(1, '#5EEAD4');
    } else if (archetype.group === 'active') {
      bg.addColorStop(0, '#D8F1FF');
      bg.addColorStop(1, '#93C5FD');
    } else if (archetype.group === 'retro') {
      bg.addColorStop(0, '#FCE7F3');
      bg.addColorStop(1, '#F9A8D4');
    } else {
      bg.addColorStop(0, '#E0F7FA');
      bg.addColorStop(1, '#A7F3D0');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // 2. Subtle graphic studio dot-grid & diagonal stripe
    ctx.fillStyle = 'rgba(18, 26, 24, 0.06)';
    for (let gy = y + 14; gy < y + h; gy += 16) {
      for (let gx = x + 14; gx < x + w - 26; gx += 16) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + h * 0.42);
    ctx.lineTo(x + w * 0.72, y - 10);
    ctx.lineTo(x + w * 0.94, y - 10);
    ctx.lineTo(x - 10, y + h * 0.64);
    ctx.closePath();
    ctx.fill();

    // 3. Official ID-booth height measurement scale ticks on right margin
    ctx.strokeStyle = 'rgba(18, 26, 24, 0.24)';
    ctx.fillStyle = 'rgba(18, 26, 24, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.font = '800 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    const marks = ['180', '170', '160', '150'];
    marks.forEach((m, idx) => {
      const my = y + h * (0.2 + idx * 0.21);
      ctx.beginPath();
      ctx.moveTo(x + w - 16, my);
      ctx.lineTo(x + w - 4, my);
      ctx.stroke();
      ctx.fillText(m, x + w - 19, my + 3);
    });
    ctx.textAlign = 'left';

    // 4. Clean editorial silhouette bust (minimalist streetwear graphic portrait)
    const cx = x + w * 0.47;
    const headCy = y + h * 0.42;
    const headR = Math.min(w, h) * 0.215;

    // Accent halo ring behind silhouette
    ctx.fillStyle = archetype.primaryColor;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(cx, headCy + 4, headR * 1.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Stylized shoulders / hoodie bust
    ctx.fillStyle = '#121A18';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.4, y + h + 6);
    ctx.quadraticCurveTo(cx - w * 0.37, y + h * 0.66, cx - headR * 0.56, y + h * 0.64);
    ctx.lineTo(cx + headR * 0.56, y + h * 0.64);
    ctx.quadraticCurveTo(cx + w * 0.37, y + h * 0.66, cx + w * 0.4, y + h + 6);
    ctx.closePath();
    ctx.fill();

    // Accent streetwear collar / tee V-stripe
    ctx.fillStyle = archetype.accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - headR * 0.44, y + h * 0.65);
    ctx.lineTo(cx, y + h * 0.84);
    ctx.lineTo(cx + headR * 0.44, y + h * 0.65);
    ctx.closePath();
    ctx.fill();

    // Neck + crisp flat graphic head silhouette
    ctx.fillStyle = '#121A18';
    ctx.fillRect(cx - headR * 0.28, headCy + headR * 0.68, headR * 0.56, headR * 0.52);

    ctx.beginPath();
    ctx.ellipse(cx, headCy, headR * 0.94, headR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rim highlight on silhouette edge (gives editorial pop instead of flat blob)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, w * 0.011);
    ctx.beginPath();
    ctx.arc(cx, headCy, headR * 0.96, Math.PI * 1.08, Math.PI * 1.62);
    ctx.stroke();

    // Archetype-specific sleek geometric street accessory (visor / headphones / crown / bolt / star)
    if (
      archetype.motif === 'radar-glasses' ||
      archetype.motif === 'clock-zen' ||
      archetype.motif === 'fast-forward' ||
      archetype.motif === 'lightning-bolt'
    ) {
      // Sleek cyber-street visor sunglasses
      const vx = cx - headR * 0.92;
      const vy = headCy - headR * 0.16;
      const vw = headR * 1.84;
      const vh = headR * 0.48;
      ctx.fillStyle = archetype.accentColor;
      roundRect(ctx, vx, vy, vw, vh, 8);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(vx + vw * 0.16, vy + 3);
      ctx.lineTo(vx + vw * 0.34, vy + 3);
      ctx.lineTo(vx + vw * 0.22, vy + vh - 3);
      ctx.lineTo(vx + vw * 0.06, vy + vh - 3);
      ctx.closePath();
      ctx.fill();
    } else if (archetype.motif === 'galaxy-crown' || archetype.motif === 'crown-phone') {
      // Minimal geometric gold crown hovering cleanly above silhouette
      ctx.fillStyle = '#FDE68A';
      ctx.strokeStyle = '#121A18';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.62, headCy - headR * 0.98);
      ctx.lineTo(cx - headR * 0.72, headCy - headR * 1.48);
      ctx.lineTo(cx - headR * 0.24, headCy - headR * 1.18);
      ctx.lineTo(cx, headCy - headR * 1.56);
      ctx.lineTo(cx + headR * 0.24, headCy - headR * 1.18);
      ctx.lineTo(cx + headR * 0.72, headCy - headR * 1.48);
      ctx.lineTo(cx + headR * 0.62, headCy - headR * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (archetype.motif === 'gamepad-cat' || archetype.motif === 'night-owl') {
      // Sleek cyber cat-ear headset
      ctx.fillStyle = archetype.primaryColor;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.78, headCy - headR * 0.64);
      ctx.lineTo(cx - headR * 0.96, headCy - headR * 1.32);
      ctx.lineTo(cx - headR * 0.22, headCy - headR * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + headR * 0.78, headCy - headR * 0.64);
      ctx.lineTo(cx + headR * 0.96, headCy - headR * 1.32);
      ctx.lineTo(cx + headR * 0.22, headCy - headR * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Studio over-ear headphones (iconic Gen-Z streetwear motif!)
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(4.5, headR * 0.14);
      ctx.beginPath();
      ctx.arc(cx, headCy - headR * 0.04, headR * 1.16, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = archetype.primaryColor;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      roundRect(ctx, cx - headR * 1.28, headCy - headR * 0.26, headR * 0.34, headR * 0.64, 8);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, cx + headR * 0.94, headCy - headR * 0.26, headR * 0.34, headR * 0.64, 8);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Crisp bottom-left Type Monogram Tag inside photo booth
    const tagH = Math.max(20, Math.round(h * 0.115));
    const tagW = Math.min(w - 20, Math.round(w * 0.56));
    ctx.fillStyle = 'rgba(18, 26, 24, 0.9)';
    roundRect(ctx, x + 10, y + h - tagH - 10, tagW, tagH, 7);
    ctx.fill();
    ctx.fillStyle = '#4ADEAA';
    ctx.font = `800 ${Math.max(10, Math.round(tagH * 0.54))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(`ID // ${archetype.code}`, x + 18, y + h - 10 - tagH * 0.3);
  }

  ctx.restore();

  // Crisp outer photo frame border
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();
  ctx.restore();
}

/**
 * 旧カード互換用（16タイプSVG以外の補助描画）
 */
function drawArchetypeMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  archetype: GenZArchetype,
  customImg: HTMLImageElement | null = null
) {
  drawIdPhotoPortrait(ctx, cx - r, cy - r, r * 2, r * 2, Math.round(r * 0.32), archetype, customImg);
}

function canvasToAsset(canvas: HTMLCanvasElement, filename: string): Promise<RenderedCardAsset> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to export canvas PNG'));
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const file = new File([blob], filename, { type: 'image/png' });
      resolve({ blob, objectUrl, file });
    }, 'image/png');
  });
}

async function ensureCanvasFonts(sampleExtra = ''): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = `${sampleExtra}Z世代認定免許証優良脳内レシート済検索完全制覇交付有効推し装備タイプ相性天敵合格不合格勝利敗北偏差値純度`;
  try {
    await Promise.allSettled([
      document.fonts.load('400 36px "Dela Gothic One"', sample),
      document.fonts.load('700 20px "Zen Maru Gothic"', sample),
      document.fonts.load('900 22px "Zen Maru Gothic"', sample),
      document.fonts.load('800 62px "JetBrains Mono"', '0123456789%./+-*ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
    ]);
    await document.fonts.ready;
  } catch {
    // Graceful fallback
  }
}

function getLicenseBandGradient(
  ctx: CanvasRenderingContext2D,
  tier: LicenseTier,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  if (tier === 'gold') {
    grad.addColorStop(0, '#FFE600');
    grad.addColorStop(0.5, '#FFD000');
    grad.addColorStop(1, '#FFA800');
  } else if (tier === 'blue') {
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.55, '#00B8FF');
    grad.addColorStop(1, '#4D7CFE');
  } else if (tier === 'green') {
    grad.addColorStop(0, '#6EE7B7');
    grad.addColorStop(0.5, '#4ADEAA');
    grad.addColorStop(1, '#10B981');
  } else {
    grad.addColorStop(0, '#D8B4FE');
    grad.addColorStop(0.5, '#A78BFA');
    grad.addColorStop(1, '#7C3AED');
  }
  return grad;
}

/**
 * 1. X (Twitter) 最適サイズ 1200x675「Z世代認定免許証 4.0（スッキリ情報整理＆装着トレカ映え版）」
 * - 5軸バーはレシートへ移設し、名前・キャラ・タイプ・純度・条件・QRに絞って圧倒的に見やすく！
 * - LR装着時は外枠が虹ホログラム、UR装着時はゴールド箔枠＋顔写真枠に推しカード絵柄バッジを表示！
 */
export async function renderLicenseCardAsset(
  result: DiagnosisResult,
  allMastered = false,
  equippedCard: TrendCard | null = null,
  challenge: ChallengeData | null = null,
  customAvatarUrl: string | null = null,
  themeId = 'classic',
  stampId = 'default',
  avatarStyle: AvatarStyleMode = 'auto'
): Promise<RenderedCardAsset> {
  const [customImg, archetypeImg] = await Promise.all([
    customAvatarUrl ? loadImageElement(customAvatarUrl) : Promise.resolve(null),
    loadImageElement(buildArchetypeSvgDataUrl(result.archetype, avatarStyle)),
    ensureCanvasFonts(
      `${result.nickname}${result.grade}${result.archetype.name}${result.archetype.tagline}${result.licenseCondition}${equippedCard?.item.name ?? ''}${challenge?.name ?? ''}`
    ),
  ]);

  const W = LICENSE_W;
  const H = LICENSE_H;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';
  const theme = getLicenseTheme(themeId);
  const useCustomTheme = theme.id !== 'classic';

  // Outer backdrop (Plan 2 Mint-Core x Cherry Pink! Upgrades to rainbow foil if LR, gold foil if UR, or custom shop theme!)
  if (equippedCard?.rarity === 'LR') {
    const holo = ctx.createLinearGradient(0, 0, W, H);
    holo.addColorStop(0, '#FF3B8D');
    holo.addColorStop(0.35, '#FDE68A');
    holo.addColorStop(0.68, '#4ADEAA');
    holo.addColorStop(1, '#67E8F9');
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, W, H);
  } else if (equippedCard?.rarity === 'UR') {
    const gold = ctx.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, '#FDE68A');
    gold.addColorStop(0.5, '#FBBF24');
    gold.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, W, H);
  } else if (useCustomTheme) {
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, theme.headerStops[0]);
    bgGrad.addColorStop(0.5, theme.headerStops[1]);
    bgGrad.addColorStop(1, theme.headerStops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let x = 0; x < W; x += 48) {
      ctx.fillRect(x, 0, 1, H);
    }
  } else {
    ctx.fillStyle = '#E8FAF3';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(18, 26, 24, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  // Main Card Container
  const pad = 34;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;

  ctx.fillStyle = '#121A18';
  roundRect(ctx, pad + 10, pad + 10, cardW, cardH, 28);
  ctx.fill();

  ctx.fillStyle = useCustomTheme ? theme.cardBg : '#FFFFFF';
  roundRect(ctx, pad, pad, cardW, cardH, 28);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = useCustomTheme ? theme.borderHex : '#121A18';
  ctx.stroke();

  // Header band strictly clipped inside card corners
  const bandH = 92;
  ctx.save();
  roundRect(ctx, pad, pad, cardW, cardH, 28);
  ctx.clip();
  if (useCustomTheme) {
    const customBand = ctx.createLinearGradient(pad, pad, W - pad, pad + bandH);
    customBand.addColorStop(0, theme.headerStops[0]);
    customBand.addColorStop(0.5, theme.headerStops[1]);
    customBand.addColorStop(1, theme.headerStops[2]);
    ctx.fillStyle = customBand;
  } else {
    ctx.fillStyle = getLicenseBandGradient(ctx, result.licenseTier, pad, pad, W - pad, pad + bandH);
  }
  ctx.fillRect(pad, pad, cardW, bandH);
  // Subtle diagonal gleam in background layer only
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(pad + 430, pad);
  ctx.lineTo(pad + 490, pad);
  ctx.lineTo(pad + 450, pad + bandH);
  ctx.lineTo(pad + 390, pad + bandH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(pad, pad + bandH);
  ctx.lineTo(W - pad, pad + bandH);
  ctx.lineWidth = 4;
  ctx.strokeStyle = useCustomTheme ? theme.borderHex : '#141414';
  ctx.stroke();

  // Header Title
  const headerDark = useCustomTheme ? theme.headerTextDark : result.licenseTier !== 'fossil';
  ctx.fillStyle = headerDark ? '#141414' : '#FFFFFF';
  ctx.font = `400 34px ${fontDisplay}`;
  ctx.fillText('Z世代認定免許証', pad + 28, pad + 59);

  // Tier Pill (clamped radius = height / 2 = 20!)
  const isSurvival = result.mode === 'survival';
  const sameModeChallenge = challenge && challenge.mode === result.mode ? challenge : null;
  const isLimitedType = Boolean(result.archetype.isLimited && result.archetype.limitedBadge);
  const vsIsSurvival = Boolean(
    sameModeChallenge && isSurvival && typeof sameModeChallenge.survivalStreak === 'number'
  );
  const vsMyVal = vsIsSurvival ? (result.survivalStreak ?? result.scoreCount) : result.purity;
  const vsOppVal = vsIsSurvival ? sameModeChallenge!.survivalStreak! : (sameModeChallenge?.purity ?? 0);
  const vsUnit = vsIsSurvival ? '問' : '%';
  const tierText =
    sameModeChallenge
      ? vsMyVal > vsOppVal
        ? `⚔️ ${sameModeChallenge.name}に+${vsMyVal - vsOppVal}${vsUnit}勝利!`
        : vsMyVal === vsOppVal
          ? `⚔️ ${sameModeChallenge.name}と完全ドロー!`
          : `🔥 ${sameModeChallenge.name}に-${vsOppVal - vsMyVal}${vsUnit}敗北`
      : result.licenseTierLabel.includes('仮免許')
        ? result.licenseTierLabel
        : isLimitedType
          ? isSurvival
            ? `✨ ${result.archetype.limitedBadge}・${result.survivalStreak ?? result.scoreCount}問`
            : `✨ ${result.archetype.limitedBadge}`
          : isSurvival
            ? `🔥 SURVIVAL ${result.survivalStreak ?? result.scoreCount}問突破！`
            : result.licenseTier === 'gold'
              ? `★ 優良ゴールド免許`
              : `${result.licenseTierLabel}`;

  ctx.font = `900 17px ${fontSans}`;
  const tierW = Math.min(350, ctx.measureText(tierText).width + 34);
  ctx.fillStyle =
    isLimitedType && !sameModeChallenge && !result.licenseTierLabel.includes('仮免許')
      ? '#121A18'
      : isSurvival || sameModeChallenge
        ? '#D61F6E'
        : result.licenseTier === 'gold'
          ? '#121A18'
          : '#FFFFFF';
  roundRect(ctx, pad + 334, pad + 26, tierW, 40, 20);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();
  ctx.fillStyle =
    isLimitedType && !sameModeChallenge && !result.licenseTierLabel.includes('仮免許')
      ? '#FDE68A'
      : isSurvival || sameModeChallenge
        ? '#FFFFFF'
        : result.licenseTier === 'gold'
          ? '#4ADEAA'
          : '#121A18';
  ctx.textAlign = 'center';
  drawFittedText(ctx, tierText, pad + 334 + tierW / 2, pad + 52, tierW - 18, 17, 13, '900', fontSans);

  // Right type serial code (Lv removed!)
  const serialText = `2026 // TYPE:${result.archetype.code}`;
  ctx.fillStyle = '#121A18';
  roundRect(ctx, W - pad - 266, pad + 24, 238, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#4ADEAA';
  ctx.font = `800 17px ${fontMono}`;
  ctx.fillText(serialText, W - pad - 147, pad + 52);
  ctx.textAlign = 'left';

  // Left Portrait Column
  const leftX = pad + 32;
  const contentY = pad + bandH + 26;
  const photoW = 286;
  const photoH = 382;

  ctx.fillStyle = '#F2FBF7';
  roundRect(ctx, leftX, contentY, photoW, photoH, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();

  // Portrait slot: custom user photo OR bespoke 24-Type Character Illustration!
  drawIdPhotoPortrait(
    ctx,
    leftX + 20,
    contentY + 16,
    photoW - 40,
    204,
    16,
    result.archetype,
    customImg ?? archetypeImg
  );

  // Red Stamp at Top-Right of photo frame (supports custom unlocked stamps!)
  const customStamp = getLicenseStamp(stampId);
  const stampColor = customStamp.id !== 'default' ? customStamp.color : '#C80064';
  const stampL1 = customStamp.id !== 'default' ? customStamp.line1 : allMastered ? '3冠' : result.passed ? '検定' : '健康脳';
  const stampL2 = customStamp.id !== 'default' ? customStamp.line2 : allMastered ? '制覇' : result.passed ? '合格' : '認定';
  ctx.save();
  ctx.translate(leftX + photoW - 38, contentY + 38);
  ctx.rotate(0.14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `${stampColor}20`;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stampColor;
  ctx.stroke();
  ctx.fillStyle = stampColor;
  ctx.font = `900 14px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(stampL1, 0, -2);
  ctx.fillText(stampL2, 0, 15);
  ctx.restore();

  // Equipped Gacha Card visual sticker badge (2-line wrap — NEVER hides long titles!)
  if (equippedCard) {
    ctx.save();
    const { x: sx, y: sy, w: sw, h: sh } = LICENSE_STICKER_RECT;
    const eqGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    if (equippedCard.rarity === 'LR') {
      eqGrad.addColorStop(0, '#FF3B8D');
      eqGrad.addColorStop(0.5, '#FDE68A');
      eqGrad.addColorStop(1, '#4ADEAA');
    } else if (equippedCard.rarity === 'UR') {
      eqGrad.addColorStop(0, '#FDE68A');
      eqGrad.addColorStop(1, '#FBBF24');
    } else if (equippedCard.rarity === 'SSR') {
      eqGrad.addColorStop(0, '#F9A8D4');
      eqGrad.addColorStop(1, '#C4B5FD');
    } else {
      eqGrad.addColorStop(0, '#A7F3D0');
      eqGrad.addColorStop(1, '#6EE7B7');
    }
    ctx.fillStyle = eqGrad;
    roundRect(ctx, sx, sy, sw, sh, 12);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#121A18';
    ctx.stroke();

    // Left dark rarity pill (fixed 44px width)
    const pillW = 44;
    const pillH = 30;
    const pillX = sx + 7;
    const pillY = sy + (sh - pillH) / 2;
    ctx.fillStyle = '#121A18';
    roundRect(ctx, pillX, pillY, pillW, pillH, 7);
    ctx.fill();
    ctx.fillStyle = equippedCard.rarity === 'LR' || equippedCard.rarity === 'UR' ? '#FDE68A' : '#4ADEAA';
    ctx.font = `800 12.5px ${fontMono}`;
    ctx.textAlign = 'center';
    ctx.fillText(equippedCard.rarity, pillX + pillW / 2, pillY + 20);

    // Right 2-line auto-wrapped name slot (fits ALL 30 card names completely with ZERO truncation!)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#121A18';
    drawTwoLineStickerText(
      ctx,
      `${equippedCard.emoji} ${equippedCard.item.name}`,
      pillX + pillW + 8,
      sy + sh / 2,
      sw - pillW - 22,
      fontSans
    );
    ctx.restore();
  }

  // Nickname & Issue Date inside photo frame
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141414';
  drawFittedText(
    ctx,
    result.nickname,
    leftX + photoW / 2,
    contentY + (equippedCard ? 326 : 292),
    photoW - 28,
    27,
    16,
    '900',
    fontSans
  );

  const today = new Date().toLocaleDateString('ja-JP');
  ctx.font = `700 14px ${fontMono}`;
  ctx.fillStyle = '#555555';
  ctx.fillText(
    `交付 ${today} / 有効:次の流行まで`,
    leftX + photoW / 2,
    contentY + (equippedCard ? 358 : 330)
  );
  ctx.textAlign = 'left';

  // Right Column (Ultra-clean, big, scannable typography!)
  const rightX = leftX + photoW + 32;
  const rightW = W - pad - 32 - rightX;

  // Row 1: Type Code Pill + Grade Pill + Pass/Fail Pill
  ctx.fillStyle = result.archetype.primaryColor;
  roundRect(ctx, rightX, contentY, 120, 42, 21);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 19px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(result.archetype.code, rightX + 60, contentY + 28);

  const gradeX = rightX + 132;
  ctx.font = `900 19px ${fontSans}`;
  const gradeW = Math.min(260, Math.max(155, ctx.measureText(result.grade).width + 42));
  ctx.fillStyle = result.gradeColor;
  roundRect(ctx, gradeX, contentY, gradeW, 42, 21);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = result.gradeTextColor;
  drawFittedText(ctx, result.grade, gradeX + gradeW / 2, contentY + 28, gradeW - 20, 19, 14, '900', fontSans);

  const passX = gradeX + gradeW + 12;
  const passW = Math.min(190, rightX + rightW - passX);
  ctx.fillStyle = isSurvival ? '#D61F6E' : result.passed ? '#047857' : '#121A18';
  roundRect(ctx, passX, contentY, passW, 42, 21);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isSurvival || result.passed ? '#FFFFFF' : '#FDE68A';
  drawFittedText(
    ctx,
    isSurvival ? `🔥 ${result.survivalStreak ?? result.scoreCount}問突破` : result.passed ? '🎉 認定クリア' : '🌱 伸びしろ枠',
    passX + passW / 2,
    contentY + 28,
    passW - 18,
    17,
    13,
    '900',
    fontSans
  );
  ctx.textAlign = 'left';

  // Row 2: Huge Archetype Title + Tagline
  ctx.fillStyle = '#121A18';
  drawFittedText(ctx, result.archetype.name, rightX, contentY + 102, rightW, 46, 28, '400', fontDisplay);

  ctx.fillStyle = '#BE185D';
  drawFittedText(ctx, formatTagline(result.archetype.tagline), rightX, contentY + 136, rightW, 19, 14, '900', fontSans);

  // Row 3: 3 Big KPI Boxes (Survival shows Cleared / Max Combo / Best!)
  const kpiY = contentY + 158;
  const kpiGap = 14;
  const kpiW = (rightW - kpiGap * 2) / 3;
  const kpiH = 104;
  const kpis = isSurvival
    ? [
        { label: '突破問題数', val: `${result.survivalStreak ?? result.scoreCount}問`, bg: '#121A18', fg: '#4ADEAA', lfg: '#FFFFFF', isMono: true },
        { label: '最大連続正解', val: `${result.maxCombo ?? result.scoreCount}連`, bg: '#FDE68A', fg: '#121A18', lfg: '#121A18', isMono: true },
        { label: '自己ベスト', val: `${result.survivalBest ?? result.scoreCount}問`, bg: '#E0F7FA', fg: '#BE185D', lfg: '#121A18', isMono: true },
      ]
    : [
        { label: 'Z世代純度', val: `${result.purity}%`, bg: '#121A18', fg: '#4ADEAA', lfg: '#FFFFFF', isMono: true },
        { label: '正解数', val: `${result.scoreCount}/${result.totalCount}`, bg: '#FDE68A', fg: '#121A18', lfg: '#121A18', isMono: true },
        { label: 'トレンド体感', val: result.trendEraLabel, bg: '#E0F7FA', fg: '#121A18', lfg: '#121A18', isMono: false },
      ];

  kpis.forEach((k, idx) => {
    const kx = rightX + idx * (kpiW + kpiGap);
    ctx.fillStyle = k.bg;
    roundRect(ctx, kx, kpiY, kpiW, kpiH, 18);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#141414';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = k.lfg;
    ctx.font = `800 15px ${fontSans}`;
    ctx.fillText(k.label, kx + kpiW / 2, kpiY + 30);

    ctx.fillStyle = k.fg;
    drawFittedText(
      ctx,
      k.val,
      kx + kpiW / 2,
      kpiY + 80,
      kpiW - 20,
      k.isMono ? 44 : 26,
      16,
      '800',
      k.isMono ? fontMono : fontSans
    );
  });
  ctx.textAlign = 'left';

  // Row 4: License Condition Box + Real Scannable QR Code!
  const condY = kpiY + kpiH + 18;
  const qrSize = 102;
  const condW = rightW - qrSize - 16;

  ctx.fillStyle = '#EDF9F4';
  roundRect(ctx, rightX, condY, condW, qrSize, 16);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();

  ctx.fillStyle = '#BE185D';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText('▼ 免許の条件等', rightX + 16, condY + 28);

  ctx.fillStyle = '#141414';
  ctx.font = `700 18px ${fontSans}`;
  const condLines = wrapText(ctx, result.licenseCondition, condW - 32);
  condLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX + 16, condY + 57 + idx * 26);
  });

  // Scannable QR linking to Challenge URL!
  drawQrCode(ctx, buildChallengeUrl(result, avatarStyle), rightX + condW + 16, condY, qrSize);

  // Footer (Clean ID bar — NO survey citation text on the share card!)
  const footerY = H - pad - 18;
  ctx.fillStyle = '#526560';
  ctx.font = `800 13px ${fontMono}`;
  ctx.fillText('GEN-Z LICENSE // 2026', leftX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#121A18';
  ctx.font = `800 14px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}  #Z世代検定2026`, W - pad - 32, footerY);
  ctx.textAlign = 'left';

  return canvasToAsset(canvas, `genz-license-${result.archetype.code}-${result.purity}pct.png`);
}

function traceReceiptPath(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  zig = 14
) {
  const teeth = Math.floor(rw / (zig * 2));
  const step = rw / teeth;
  ctx.beginPath();
  ctx.moveTo(rx, ry + zig);
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(rx + i * step + step / 2, ry);
    ctx.lineTo(rx + (i + 1) * step, ry + zig);
  }
  ctx.lineTo(rx + rw, ry + rh - zig);
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(rx + i * step - step / 2, ry + rh);
    ctx.lineTo(rx + (i - 1) * step, ry + rh - zig);
  }
  ctx.closePath();
}

/**
 * 2. Instagram ストーリーズ完全対応 900x1600「Z世代 脳内レシート」
 * - 免許証から移設した5大界隈ミニバー＋明細＋ドパガキ税＋メンション枠＋URL！
 */
export async function renderReceiptCardAsset(
  result: DiagnosisResult,
  equippedCard: TrendCard | null = null
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(
    `${result.nickname}${result.archetype.name}${result.archetype.tagline}${equippedCard?.item.name ?? ''}`
  );

  const W = 900;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#C8FF2E');
  bgGrad.addColorStop(0.5, '#00D4FF');
  bgGrad.addColorStop(1, '#FF2E93');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 14;
  for (let i = -H; i < W + H; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
  }

  const rx = 64;
  const ry = 168;
  const rw = W - rx * 2;
  const rh = 1264;

  ctx.save();
  ctx.translate(12, 12);
  traceReceiptPath(ctx, rx, ry, rw, rh);
  ctx.fillStyle = 'rgba(20, 20, 20, 0.36)';
  ctx.fill();
  ctx.restore();

  traceReceiptPath(ctx, rx, ry, rw, rh);
  ctx.fillStyle = '#FAF9F2';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  const innerX = rx + 40;
  const innerW = rw - 80;
  let y = ry + 62;

  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.font = `400 33px ${fontDisplay}`;
  ctx.fillText('Z-GEN MART 2026', W / 2, y);
  y += 26;
  ctx.font = `700 15px ${fontMono}`;
  ctx.fillText(`*** TYPE: ${result.archetype.code}  //  ${result.passed ? 'PASSED' : 'RETRY'} ***`, W / 2, y);
  y += 22;
  ctx.fillStyle = '#555555';
  const nowStr = new Date().toLocaleDateString('ja-JP');
  ctx.font = `700 14.5px ${fontMono}`;
  ctx.fillText(`DATE: ${nowStr}   CUSTOMER: ${result.nickname}`, W / 2, y, innerW);

  const drawDash = (yy: number) => {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, yy);
    ctx.lineTo(innerX + innerW, yy);
    ctx.stroke();
    ctx.restore();
  };

  y += 16;
  drawDash(y);
  y += 38;

  ctx.fillStyle = '#141414';
  drawFittedText(ctx, `[${result.archetype.code}] ${result.archetype.name}`, W / 2, y, innerW, 28, 20, '900', fontSans);
  y += 28;
  ctx.fillStyle = '#C80064';
  drawFittedText(ctx, result.viralHook, W / 2, y, innerW, 18, 13, '900', fontSans);

  y += 62;
  ctx.fillStyle = '#141414';
  ctx.font = `800 66px ${fontMono}`;
  ctx.fillText(`${result.purity}%`, W / 2, y);
  y += 26;
  ctx.font = `700 17px ${fontMono}`;
  ctx.fillText(`DEV: ${result.deviation}  /  ${result.trendEraLabel}`, W / 2, y);

  y += 20;
  drawDash(y);
  y += 26;

  // Itemized breakdown
  ctx.textAlign = 'left';
  ctx.font = `800 14px ${fontMono}`;
  ctx.fillStyle = '#666666';
  ctx.fillText('ITEM (2026 TRENDS)', innerX, y);
  ctx.textAlign = 'right';
  ctx.fillText('GAP / RESULT', innerX + innerW, y);
  y += 24;

  result.receiptItems.slice(0, 10).forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = item.hit ? '#141414' : '#8A8A8A';
    ctx.font = `700 16.5px ${fontSans}`;
    const trimmed = item.label.length > 18 ? item.label.slice(0, 17) + '…' : item.label;
    ctx.fillText(trimmed, innerX, y);

    ctx.textAlign = 'right';
    ctx.font = `800 16px ${fontMono}`;
    ctx.fillStyle = item.hit ? '#007A33' : '#999999';
    ctx.fillText(item.rightText, innerX + innerW, y);
    y += 29;
  });

  y += 4;
  drawDash(y);
  y += 24;

  // Compact 5-Axis Sync Bars (Moved here from License Card!)
  ctx.textAlign = 'left';
  ctx.font = `800 14px ${fontMono}`;
  ctx.fillStyle = '#555555';
  ctx.fillText('5-AXIS SYNC RATE', innerX, y);
  y += 18;

  AXES.forEach((ax) => {
    const val = result.axisScores[ax.key] ?? 0;
    ctx.fillStyle = '#141414';
    ctx.font = `700 15px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${ax.emoji} ${ax.shortLabel}`, innerX, y + 12);

    const bx = innerX + 108;
    const bw = innerW - 172;
    ctx.fillStyle = '#E6E5DD';
    roundRect(ctx, bx, y, bw, 13, 6.5);
    ctx.fill();
    if (val > 0) {
      ctx.fillStyle = ax.color;
      roundRect(ctx, bx, y, Math.max(13, (bw * val) / 100), 13, 6.5);
      ctx.fill();
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#141414';
    roundRect(ctx, bx, y, bw, 13, 6.5);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#141414';
    ctx.font = `800 15px ${fontMono}`;
    ctx.fillText(`${val}%`, innerX + innerW, y + 12);
    y += 24;
  });

  y += 6;
  drawDash(y);
  y += 28;

  const drawSummaryRow = (left: string, right: string, bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = `${bold ? 900 : 700} ${bold ? 21 : 16.5}px ${fontSans}`;
    ctx.fillText(left, innerX, y);
    ctx.textAlign = 'right';
    ctx.font = `800 ${bold ? 23 : 16.5}px ${fontMono}`;
    ctx.fillText(right, innerX + innerW, y, innerW * 0.6);
    y += bold ? 34 : 26;
  };

  drawSummaryRow(
    equippedCard ? '★推しトレカ装備' : '相性◎パートナー',
    equippedCard ? `[${equippedCard.rarity}] ${equippedCard.item.name}` : `${result.archetype.bestPartnerName} (${result.archetype.bestPartnerCode})`
  );
  drawSummaryRow('ドパガキ税（込）', `${result.purity >= 70 ? '+10% 課税' : '非課税（健康脳）'}`);
  drawSummaryRow('TOTAL Z-PURITY', `${result.purity}.0%`, true);

  y += 4;
  drawDash(y);
  y += 22;

  ctx.fillStyle = '#FFF7DF';
  roundRect(ctx, innerX, y, innerW, 48, 12);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C80064';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText('⚔️ 次に挑戦してほしい友達をメンション ▶  @_____________', W / 2, y + 30);
  y += 64;

  // Barcode + Short URL
  const barW = 400;
  const barX = (W - barW) / 2;
  const seed = result.purity * 13 + result.deviation * 7 + result.scoreCount * 31;
  ctx.fillStyle = '#141414';
  let cx = barX;
  for (let i = 0; i < 58 && cx < barX + barW; i++) {
    const w = ((seed + i * 19) % 4) + 2;
    const gap = ((seed + i * 11) % 3) + 2;
    ctx.fillRect(cx, y, w, 40);
    cx += w + gap;
  }
  y += 58;
  ctx.font = `800 14px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}   #Z世代検定2026`, W / 2, y);

  return canvasToAsset(canvas, `genz-receipt-${result.archetype.code}-${result.purity}pct.png`);
}

/**
 * 3. Instagramストーリーズ 9:16 縦長 900x1600「16タイプ・ストーリーカード 2.0」
 * - 修正済み roundRect で中央バグ完全解消！16Personalities級のキャラ主役ポスター＋QR付き！
 */
export async function renderArchetypeCardAsset(
  result: DiagnosisResult,
  equippedCard: TrendCard | null = null
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(
    `${result.nickname}${result.archetype.name}${result.archetype.tagline}${result.archetype.bio}${equippedCard?.item.name ?? ''}`
  );

  const W = 900;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';
  const arch = result.archetype;

  // Foil outer story backdrop
  const foil = ctx.createLinearGradient(0, 0, W, H);
  if (equippedCard?.rarity === 'LR') {
    foil.addColorStop(0, '#FF2E93');
    foil.addColorStop(0.35, '#FFE600');
    foil.addColorStop(0.68, '#C8FF2E');
    foil.addColorStop(1, '#00D4FF');
  } else {
    foil.addColorStop(0, arch.primaryColor);
    foil.addColorStop(0.5, arch.accentColor);
    foil.addColorStop(1, '#00D4FF');
  }
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal pattern in background
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = -H; i < W + H; i += 140) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 48, 0);
    ctx.lineTo(i - 260, H);
    ctx.lineTo(i - 308, H);
    ctx.closePath();
    ctx.fill();
  }

  // Story Safe-Zone Inner Card (y = 176 .. 1424)
  const cx = W / 2;
  const cardX = 56;
  const cardY = 176;
  const cardW = W - cardX * 2;
  const cardH = 1248;

  ctx.fillStyle = '#141414';
  roundRect(ctx, cardX + 12, cardY + 12, cardW, cardH, 34);
  ctx.fill();

  ctx.fillStyle = '#FFFDF5';
  roundRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Top Header Strip
  ctx.fillStyle = '#141414';
  roundRect(ctx, cardX + 26, cardY + 26, cardW - 52, 66, 18);
  ctx.fill();

  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 20px ${fontMono}`;
  ctx.fillText('GEN-Z 16 TYPES // 2026', cardX + 48, cardY + 67);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFE600';
  ctx.font = `900 20px ${fontSans}`;
  ctx.fillText(`${result.gradeEmoji} ${result.grade}`, cardX + cardW - 48, cardY + 68);
  ctx.textAlign = 'left';

  // Big Y2K Character Mascot
  drawArchetypeMascot(ctx, cx, cardY + 292, 156, arch);

  // Clean 4-letter code pill (Clamped radius = 28 -> ZERO black star bug!)
  const pillW = 224;
  const pillH = 56;
  ctx.fillStyle = '#141414';
  roundRect(ctx, cx - pillW / 2, cardY + 418, pillW, pillH, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.fillStyle = '#FFE600';
  ctx.font = `800 32px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(arch.code, cx, cardY + 458);

  // Archetype Title & Tagline
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, arch.name, cx, cardY + 536, cardW - 76, 48, 30, '400', fontDisplay);

  ctx.fillStyle = '#C80064';
  drawFittedText(ctx, formatTagline(arch.tagline), cx, cardY + 576, cardW - 80, 21, 15, '900', fontSans);

  // Equipped Gacha Badge (if equipped)
  let nextY = cardY + 606;
  if (equippedCard) {
    const eqW = cardW - 140;
    const eqH = 44;
    const eqGrad = ctx.createLinearGradient(cx - eqW / 2, nextY, cx + eqW / 2, nextY + eqH);
    eqGrad.addColorStop(0, '#FFE600');
    eqGrad.addColorStop(1, '#C8FF2E');
    ctx.fillStyle = eqGrad;
    roundRect(ctx, cx - eqW / 2, nextY, eqW, eqH, 22);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#141414';
    ctx.stroke();
    ctx.fillStyle = '#141414';
    drawFittedText(
      ctx,
      `${equippedCard.emoji} ★推し装備：[${equippedCard.rarity}] ${equippedCard.item.name}`,
      cx,
      nextY + 29,
      eqW - 24,
      18,
      13,
      '900',
      fontSans
    );
    nextY += 62;
  }

  // 3 KPI Pills
  const statGap = 14;
  const statW = (cardW - 64 - statGap * 2) / 3;
  const statH = 104;
  const statX0 = cardX + 32;
  const kpis = [
    { label: 'Z世代純度', val: `${result.purity}%`, bg: '#141414', fg: '#C8FF2E', lfg: '#FFFFFF', isMono: true },
    { label: '偏差値', val: `${result.deviation}`, bg: '#FFE600', fg: '#141414', lfg: '#141414', isMono: true },
    { label: 'トレンド感', val: result.trendEraLabel, bg: '#E0FAFF', fg: '#141414', lfg: '#141414', isMono: false },
  ];

  kpis.forEach((st, i) => {
    const sx = statX0 + i * (statW + statGap);
    ctx.fillStyle = st.bg;
    roundRect(ctx, sx, nextY, statW, statH, 20);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#141414';
    ctx.stroke();
    ctx.fillStyle = st.lfg;
    ctx.font = `800 16px ${fontSans}`;
    ctx.fillText(st.label, sx + statW / 2, nextY + 32);
    ctx.fillStyle = st.fg;
    drawFittedText(
      ctx,
      st.val,
      sx + statW / 2,
      nextY + 80,
      statW - 18,
      st.isMono ? 40 : 22,
      15,
      '800',
      st.isMono ? fontMono : fontSans
    );
  });

  // Bio & Compatibility Card (fills cleanly down toward QR footer)
  const footY = cardY + cardH - 134;
  const bioY = nextY + statH + 22;
  const bioW = cardW - 64;
  const bioH = Math.max(224, footY - bioY - 24);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, statX0, bioY, bioW, bioH, 22);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#141414';
  ctx.font = `700 20px ${fontSans}`;
  const bioLines = wrapText(ctx, arch.bio, bioW - 44);
  bioLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, statX0 + 22, bioY + 42 + idx * 31);
  });

  // Dashed divider inside bio card
  const divY = bioY + 132;
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(statX0 + 22, divY);
  ctx.lineTo(statX0 + bioW - 22, divY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#007A33';
  ctx.font = `900 18px ${fontSans}`;
  ctx.fillText(`💘 相性◎：${arch.bestPartnerName} (${arch.bestPartnerCode})`, statX0 + 22, divY + 36, bioW - 44);
  ctx.fillStyle = '#C80064';
  ctx.fillText(`😈 天敵：${arch.frenemyName}`, statX0 + 22, divY + 70, bioW - 44);

  if (bioH >= 256) {
    ctx.fillStyle = '#444444';
    ctx.font = `800 16px ${fontSans}`;
    ctx.fillText(`📌 条件：${result.licenseCondition}`, statX0 + 22, divY + 106, bioW - 44);
  }

  // Bottom Row: Player Name + URL + Scannable QR!
  const qrSize = 104;
  drawQrCode(ctx, buildChallengeUrl(result), cardX + cardW - 32 - qrSize, footY, qrSize);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, `🪪 ${result.nickname}`, statX0, footY + 34, bioW - qrSize - 24, 24, 16, '900', fontSans);
  ctx.fillStyle = '#555555';
  ctx.font = `800 16px ${fontSans}`;
  ctx.fillText('QRから同じ検定に挑戦できる！', statX0, footY + 66);
  ctx.fillStyle = '#141414';
  ctx.font = `800 15px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}  #Z世代検定2026`, statX0, footY + 94, bioW - qrSize - 24);

  return canvasToAsset(canvas, `genz-story-${arch.code}-${result.purity}pct.png`);
}

/**
 * 4. ⚔️ 挑戦状VS比較カード（1200x675 — 友達からの挑戦を受けた人専用！）
 */
export async function renderChallengeVsCardAsset(
  result: DiagnosisResult,
  challenge: ChallengeData,
  customAvatarUrl: string | null = null,
  avatarStyle: AvatarStyleMode = 'auto'
): Promise<RenderedCardAsset> {
  const challengerArch = findArchetypeByCode(challenge.archetypeCode);
  const isSurvVs = result.mode === 'survival' && typeof challenge.survivalStreak === 'number';
  const myVal = isSurvVs ? (result.survivalStreak ?? result.scoreCount) : result.purity;
  const oppVal = isSurvVs ? challenge.survivalStreak! : challenge.purity;
  const unit = isSurvVs ? '問' : '%';
  const diff = myVal - oppVal;
  const won = diff > 0;
  const draw = diff === 0;
  const modeLabel = MODE_LABELS[result.mode] ?? 'ガチZ世代検定';

  const [myCustomImg, myArchImg, oppArchImg] = await Promise.all([
    customAvatarUrl ? loadImageElement(customAvatarUrl) : Promise.resolve(null),
    loadImageElement(buildArchetypeSvgDataUrl(result.archetype, avatarStyle)),
    challengerArch
      ? loadImageElement(buildArchetypeSvgDataUrl(challengerArch, challenge.avatarStyle ?? 'auto'))
      : Promise.resolve(null),
    ensureCanvasFonts(
      `${result.nickname}${challenge.name}${result.archetype.name}${challengerArch?.name ?? challenge.grade}${modeLabel}勝利敗北完全ドロー`
    ),
  ]);

  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';

  // Crisp Pop-Brutalist Dark VS Arena
  ctx.fillStyle = '#0F1715';
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(0, 0, W, H);
  if (won) {
    grad.addColorStop(0, '#4ADEAA');
    grad.addColorStop(1, '#0EA5E9');
  } else if (draw) {
    grad.addColorStop(0, '#FDE68A');
    grad.addColorStop(1, '#F59E0B');
  } else {
    grad.addColorStop(0, '#FF3B8D');
    grad.addColorStop(1, '#7C3AED');
  }
  ctx.fillStyle = grad;
  roundRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.fill();

  // Inner dark stage
  ctx.fillStyle = '#121A18';
  roundRect(ctx, 32, 32, W - 64, H - 64, 22);
  ctx.fill();

  // Subtle decorative grid dots in background
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let gx = 56; gx < W - 48; gx += 32) {
    for (let gy = 56; gy < H - 48; gy += 32) {
      ctx.fillRect(gx, gy, 3, 3);
    }
  }
  ctx.restore();

  // Top mode eyebrow pill
  ctx.textAlign = 'center';
  const eyebrow = `CHALLENGE BATTLE // ${modeLabel}`;
  ctx.font = `900 17px ${fontSans}`;
  const ew = Math.min(540, ctx.measureText(eyebrow).width + 44);
  ctx.fillStyle = won ? '#047857' : draw ? '#B45309' : '#BE185D';
  roundRect(ctx, W / 2 - ew / 2, 50, ew, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(eyebrow, W / 2, 73);

  // Main dramatic outcome headline
  const headline = won
    ? `🏆 ${challenge.name}に +${diff}${unit}差で勝利！`
    : draw
      ? `⚡ ${challenge.name}と完全ドロー！`
      : `🔥 ${challenge.name}に ${Math.abs(diff)}${unit}差で敗北…`;
  ctx.fillStyle = '#FFFFFF';
  drawFittedText(ctx, headline, W / 2, 144, W - 128, 48, 26, '400', fontDisplay);

  // Side-by-side fighter cards with character portraits!
  const boxY = 176;
  const boxW = 508;
  const boxH = 314;
  const leftX = 62;
  const rightX = W - 62 - boxW;

  const drawFighter = (
    bx: number,
    name: string,
    scoreVal: number,
    typeCode: string | null,
    typeName: string,
    avatar: HTMLImageElement | null,
    accentHex: string,
    isWinner: boolean,
    roleTag: string
  ) => {
    ctx.fillStyle = isWinner ? '#FFFDF8' : '#1D2825';
    roundRect(ctx, bx, boxY, boxW, boxH, 24);
    ctx.fill();
    ctx.lineWidth = isWinner ? 5 : 3;
    ctx.strokeStyle = isWinner ? (won ? '#4ADEAA' : draw ? '#FDE68A' : '#FF3B8D') : '#384A44';
    ctx.stroke();

    // Top role badge
    const pillW = 216;
    ctx.fillStyle = isWinner ? '#121A18' : 'rgba(255,255,255,0.1)';
    roundRect(ctx, bx + 22, boxY + 20, pillW, 32, 16);
    ctx.fill();
    ctx.fillStyle = isWinner ? '#FDE68A' : '#CBD5E1';
    ctx.font = `900 15px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText(roleTag, bx + 22 + pillW / 2, boxY + 41);

    // Portrait (left side inside fighter box)
    const avX = bx + 24;
    const avY = boxY + 72;
    const avSize = 148;
    if (avatar) {
      ctx.save();
      roundRect(ctx, avX, avY, avSize, avSize, 22);
      ctx.clip();
      const sRatio = avatar.width / avatar.height;
      let sx = 0, sy = 0, sw = avatar.width, sh = avatar.height;
      if (sRatio > 1) {
        sw = avatar.height;
        sx = (avatar.width - sw) / 2;
      } else {
        sh = avatar.width;
        sy = (avatar.height - sh) / 2;
      }
      ctx.drawImage(avatar, sx, sy, sw, sh, avX, avY, avSize, avSize);
      ctx.restore();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#121A18';
      roundRect(ctx, avX, avY, avSize, avSize, 22);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2A3934';
      roundRect(ctx, avX, avY, avSize, avSize, 22);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4ADEAA';
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.font = `900 54px ${fontSans}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚔️', avX + avSize / 2, avY + avSize / 2 + 18);
    }

    // Fighter details (right side inside fighter box)
    const tx = avX + avSize + 20;
    const tw = bx + boxW - tx - 20;
    ctx.textAlign = 'left';

    ctx.fillStyle = isWinner ? '#121A18' : '#FFFFFF';
    drawFittedText(ctx, name, tx, boxY + 102, tw, 28, 18, '900', fontSans);

    ctx.fillStyle = isWinner ? '#D61F6E' : '#4ADEAA';
    const scoreText = `${scoreVal}${unit}`;
    drawFittedText(ctx, scoreText, tx, boxY + 180, tw, 68, 42, '800', fontMono);

    if (typeCode) {
      ctx.fillStyle = accentHex;
      roundRect(ctx, tx, boxY + 198, 72, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13px ${fontMono}`;
      ctx.textAlign = 'center';
      ctx.fillText(typeCode, tx + 36, boxY + 215);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = isWinner ? '#334155' : '#CBD5E1';
    drawFittedText(
      ctx,
      typeName,
      typeCode ? tx + 80 : tx,
      boxY + 216,
      typeCode ? tw - 80 : tw,
      17,
      12,
      '900',
      fontSans
    );

    // Bottom score progress bar inside fighter card
    const barX = bx + 24;
    const barY = boxY + 254;
    const barW = boxW - 48;
    const barH = 22;
    const ratio = isSurvVs
      ? Math.min(1, scoreVal / Math.max(20, myVal, oppVal, 1))
      : Math.min(1, Math.max(0, scoreVal / 100));
    ctx.fillStyle = isWinner ? '#E2E8F0' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, barX, barY, barW, barH, 11);
    ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = isWinner ? '#10B981' : '#38BDF8';
      roundRect(ctx, barX, barY, Math.max(22, Math.round(barW * ratio)), barH, 11);
      ctx.fill();
    }
  };

  drawFighter(
    leftX,
    result.nickname,
    myVal,
    result.archetype.code,
    result.archetype.name,
    myCustomImg ?? myArchImg,
    result.archetype.primaryColor,
    won || draw,
    won ? '👑 WINNER（あなた）' : draw ? '⚡ DRAW（あなた）' : 'YOU（あなた）'
  );
  drawFighter(
    rightX,
    challenge.name,
    oppVal,
    challengerArch?.code ?? null,
    challengerArch?.name ?? challenge.grade,
    oppArchImg,
    challengerArch?.primaryColor ?? '#6366F1',
    !won && !draw,
    !won && !draw ? '👑 WINNER（挑戦者）' : draw ? '⚡ DRAW（挑戦者）' : 'CHALLENGER'
  );

  // Center VS medallion
  const vsCy = boxY + boxH / 2 - 8;
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(W / 2, vsCy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();
  ctx.fillStyle = '#121A18';
  ctx.textAlign = 'center';
  ctx.font = `400 34px ${fontDisplay}`;
  ctx.fillText('VS', W / 2, vsCy + 12);

  // Bottom bar + QR code for rematch/next friend
  const qrSize = 86;
  const qrX = W - 62 - qrSize;
  const qrY = H - 52 - qrSize;
  try {
    const qrUrl = await QRCode.toDataURL(buildChallengeUrl(result, avatarStyle), {
      width: qrSize,
      margin: 1,
      color: { dark: '#121A18', light: '#FFFFFF' },
    });
    const qrImg = await loadImageElement(qrUrl);
    if (qrImg) {
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 12);
      ctx.fill();
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    }
  } catch {
    // Ignore QR errors
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4ADEAA';
  ctx.font = `900 20px ${fontSans}`;
  ctx.fillText('次は誰が受けて立つ？ QRから挑戦状を受け取る →', 62, H - 96);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `800 17px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}   #Z世代検定2026`, 62, H - 64);

  return canvasToAsset(canvas, `genz-vs-${myVal}v${oppVal}.png`);
}

/**
 * 5. 👑 ガチャ全30種コンプリート記念カード（1080x1080）
 */
export async function renderCompleteCardAsset(
  nickname: string,
  totalPulls: number
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(`${nickname}2026トレンド完全制覇者コンプリート記念証`);

  const S = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';

  const holo = ctx.createLinearGradient(0, 0, S, S);
  holo.addColorStop(0, '#FF2E93');
  holo.addColorStop(0.32, '#FFE600');
  holo.addColorStop(0.65, '#C8FF2E');
  holo.addColorStop(1, '#00D4FF');
  ctx.fillStyle = holo;
  ctx.fillRect(0, 0, S, S);

  const pad = 48;
  ctx.fillStyle = '#141414';
  roundRect(ctx, pad, pad, S - pad * 2, S - pad * 2, 36);
  ctx.fill();

  ctx.strokeStyle = '#FFE600';
  ctx.lineWidth = 6;
  roundRect(ctx, pad + 18, pad + 18, S - (pad + 18) * 2, S - (pad + 18) * 2, 26);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 24px ${fontMono}`;
  ctx.fillText('ALL 30/30 CARDS COLLECTED // 2026', S / 2, 162);

  ctx.font = '132px sans-serif';
  ctx.fillText('👑', S / 2, 340);

  ctx.fillStyle = '#FFE600';
  ctx.font = `400 58px ${fontDisplay}`;
  ctx.fillText('全30種コンプリート！', S / 2, 444);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 32px ${fontSans}`;
  ctx.fillText('限定称号：2026トレンド完全制覇者', S / 2, 514);

  // Player Box
  ctx.fillStyle = '#242428';
  roundRect(ctx, 140, 570, S - 280, 174, 24);
  ctx.fill();
  ctx.strokeStyle = '#C8FF2E';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 20px ${fontMono}`;
  ctx.fillText('MASTER COLLECTOR', S / 2, 616);
  ctx.fillStyle = '#FFFFFF';
  drawFittedText(ctx, nickname.trim() || '名無しのZ民', S / 2, 676, S - 340, 44, 24, '900', fontSans);
  ctx.fillStyle = '#CCCCCC';
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText(`TOTAL PULLS: ${totalPulls}   DATE: ${new Date().toLocaleDateString('ja-JP')}`, S / 2, 720);

  // QR + Footer
  drawQrCode(ctx, getSiteBaseUrl(), S / 2 - 64, 782, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 20px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}   #Z世代検定2026`, S / 2, 956);

  return canvasToAsset(canvas, `genz-complete-30-2026.png`);
}

/**
 * 6. 📱 Instagram ストーリーズ専用「9:16 セーフゾーン特化バズカード」（1080×1920）
 * - Instagramの上下UIセーフゾーン（上256px・下272px）を厳守し、文字量半分＆24タイプキャラ・タイプ名・純度を主役に！
 */
export async function renderStoryCardAsset(
  result: DiagnosisResult,
  equippedCard: TrendCard | null = null,
  challenge: ChallengeData | null = null,
  customAvatarUrl: string | null = null,
  themeId = 'classic',
  avatarStyle: AvatarStyleMode = 'auto'
): Promise<RenderedCardAsset> {
  const [customImg, archetypeImg] = await Promise.all([
    customAvatarUrl ? loadImageElement(customAvatarUrl) : Promise.resolve(null),
    loadImageElement(buildArchetypeSvgDataUrl(result.archetype, avatarStyle)),
    ensureCanvasFonts(
      `${result.nickname}${result.grade}${result.archetype.name}${result.archetype.tagline}${equippedCard?.item.name ?? ''}${challenge?.name ?? ''}次に診断してほしい友達`
    ),
  ]);

  const W = STORY_W;
  const H = STORY_H;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';
  const arch = result.archetype;
  const isSurvival = result.mode === 'survival';
  const cx = W / 2;
  const theme = getLicenseTheme(themeId);
  const useCustomTheme = theme.id !== 'classic';

  // 1. Vibrant Backdrop
  const foil = ctx.createLinearGradient(0, 0, W, H);
  if (equippedCard?.rarity === 'LR') {
    foil.addColorStop(0, '#FF3B8D');
    foil.addColorStop(0.35, '#FDE68A');
    foil.addColorStop(0.68, '#4ADEAA');
    foil.addColorStop(1, '#67E8F9');
  } else if (equippedCard?.rarity === 'UR') {
    foil.addColorStop(0, '#FDE68A');
    foil.addColorStop(0.5, '#FBBF24');
    foil.addColorStop(1, '#FF5EA8');
  } else if (useCustomTheme) {
    foil.addColorStop(0, theme.headerStops[0]);
    foil.addColorStop(0.5, theme.headerStops[1]);
    foil.addColorStop(1, theme.headerStops[2]);
  } else if (isSurvival) {
    foil.addColorStop(0, '#121A18');
    foil.addColorStop(0.5, '#D61F6E');
    foil.addColorStop(1, '#4ADEAA');
  } else {
    foil.addColorStop(0, '#4ADEAA');
    foil.addColorStop(0.55, '#6EE7B7');
    foil.addColorStop(1, '#FF3B8D');
  }
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = -H; i < W + H; i += 160) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 54, 0);
    ctx.lineTo(i - 300, H);
    ctx.lineTo(i - 354, H);
    ctx.closePath();
    ctx.fill();
  }

  // 2. SINGLE ULTRA-CLEAN SAFE-ZONE CARD (y = 256 .. 1648 — strictly clears IG top 250px & bottom 260px UI!)
  const cardX = 64;
  const cardW = W - cardX * 2;
  const cardY = 256;
  const cardH = 1392;

  ctx.fillStyle = '#121A18';
  roundRect(ctx, cardX + 14, cardY + 14, cardW, cardH, 36);
  ctx.fill();

  ctx.fillStyle = useCustomTheme ? theme.cardBg : '#FFFFFF';
  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = useCustomTheme ? theme.borderHex : '#121A18';
  ctx.stroke();

  // Header Band
  const bandH = 92;
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.clip();
  if (useCustomTheme) {
    const customBand = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + bandH);
    customBand.addColorStop(0, theme.headerStops[0]);
    customBand.addColorStop(0.5, theme.headerStops[1]);
    customBand.addColorStop(1, theme.headerStops[2]);
    ctx.fillStyle = customBand;
  } else {
    ctx.fillStyle = getLicenseBandGradient(ctx, result.licenseTier, cardX, cardY, cardX + cardW, cardY + bandH);
  }
  ctx.fillRect(cardX, cardY, cardW, bandH);
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(cardX, cardY + bandH);
  ctx.lineTo(cardX + cardW, cardY + bandH);
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = useCustomTheme ? theme.borderHex : '#121A18';
  ctx.stroke();

  const headerDark = useCustomTheme ? theme.headerTextDark : result.licenseTier !== 'fossil';
  ctx.fillStyle = headerDark ? '#121A18' : '#FFFFFF';
  ctx.font = `400 34px ${fontDisplay}`;
  ctx.textAlign = 'left';
  ctx.fillText('#Z世代検定 2026', cardX + 30, cardY + 59);

  const sameModeChallenge = challenge && challenge.mode === result.mode ? challenge : null;
  const isLimitedStory = Boolean(arch.isLimited && arch.limitedBadge);
  const stVsSurv = Boolean(
    sameModeChallenge && isSurvival && typeof sameModeChallenge.survivalStreak === 'number'
  );
  const stMyVal = stVsSurv ? (result.survivalStreak ?? result.scoreCount) : result.purity;
  const stOppVal = stVsSurv ? sameModeChallenge!.survivalStreak! : (sameModeChallenge?.purity ?? 0);
  const badgeText = sameModeChallenge
    ? stMyVal > stOppVal
      ? `⚔️ ${sameModeChallenge.name}に勝利`
      : stMyVal === stOppVal
        ? `⚔️ 同点ドロー`
        : `⚔️ ${sameModeChallenge.name}に挑戦`
    : isLimitedStory
      ? `✨ ${arch.limitedBadge}`
      : isSurvival
        ? `🔥 サバイバル`
        : `TYPE: ${arch.code}`;
  ctx.font = `900 20px ${fontSans}`;
  const bW = Math.min(280, Math.max(175, ctx.measureText(badgeText).width + 38));
  ctx.fillStyle = '#121A18';
  roundRect(ctx, cardX + cardW - bW - 26, cardY + 22, bW, 48, 24);
  ctx.fill();
  ctx.fillStyle = isLimitedStory ? '#FDE68A' : '#4ADEAA';
  ctx.textAlign = 'center';
  drawFittedText(ctx, badgeText, cardX + cardW - bW / 2 - 26, cardY + 53, bW - 20, 20, 14, '900', fontSans);

  // 3. HUGE CENTERED 24-TYPE CHARACTER ILLUSTRATION (376x376!)
  const charSize = 376;
  const charX = cx - charSize / 2;
  const charY = cardY + bandH + 38;
  drawIdPhotoPortrait(ctx, charX, charY, charSize, charSize, 32, arch, customImg ?? archetypeImg);

  // Equipped Card Sticker (synced with STORY_STICKER_RECT!)
  if (equippedCard) {
    ctx.save();
    const { x: sx, y: sy, w: sw, h: sh } = STORY_STICKER_RECT;
    const eqGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    if (equippedCard.rarity === 'LR') {
      eqGrad.addColorStop(0, '#FF3B8D');
      eqGrad.addColorStop(0.5, '#FDE68A');
      eqGrad.addColorStop(1, '#4ADEAA');
    } else if (equippedCard.rarity === 'UR') {
      eqGrad.addColorStop(0, '#FDE68A');
      eqGrad.addColorStop(1, '#FBBF24');
    } else {
      eqGrad.addColorStop(0, '#A7F3D0');
      eqGrad.addColorStop(1, '#6EE7B7');
    }
    ctx.fillStyle = eqGrad;
    roundRect(ctx, sx, sy, sw, sh, 20);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#121A18';
    ctx.stroke();
    ctx.fillStyle = '#121A18';
    ctx.textAlign = 'center';
    drawFittedText(
      ctx,
      `${equippedCard.emoji} [${equippedCard.rarity}] ${equippedCard.item.name}`,
      sx + sw / 2,
      sy + 40,
      sw - 30,
      24,
      16,
      '900',
      fontSans
    );
    ctx.restore();
  }

  // 4. GIANT ARCHETYPE NAME + TAGLINE (Readable even at Story thumbnail size!)
  const nameY = equippedCard ? 928 : 882;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#121A18';
  drawFittedText(ctx, arch.name, cx, nameY, cardW - 76, 62, 34, '400', fontDisplay);

  ctx.fillStyle = '#BE185D';
  drawFittedText(ctx, formatTagline(arch.tagline), cx, nameY + 52, cardW - 84, 26, 17, '900', fontSans);

  // 5. BIG 2-KPI ROW (Z世代純度 + 正解数 or 突破数)
  const kpiY = nameY + 90;
  const kpiGap = 24;
  const innerX = cardX + 44;
  const innerW = cardW - 88;
  const kpiW = (innerW - kpiGap) / 2;
  const kpiH = 166;

  ctx.fillStyle = '#121A18';
  roundRect(ctx, innerX, kpiY, kpiW, kpiH, 24);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();
  ctx.fillStyle = '#A7F3D0';
  ctx.font = `900 22px ${fontSans}`;
  ctx.fillText(isSurvival ? '突破問題数' : 'Z世代純度', innerX + kpiW / 2, kpiY + 46);
  ctx.fillStyle = '#4ADEAA';
  ctx.font = `800 72px ${fontMono}`;
  ctx.fillText(
    isSurvival ? `${result.survivalStreak ?? result.scoreCount}問` : `${result.purity}%`,
    innerX + kpiW / 2,
    kpiY + 128
  );

  const k2X = innerX + kpiW + kpiGap;
  ctx.fillStyle = '#FDE68A';
  roundRect(ctx, k2X, kpiY, kpiW, kpiH, 24);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#121A18';
  ctx.font = `900 22px ${fontSans}`;
  ctx.fillText(isSurvival ? '最大連続正解' : '正解数', k2X + kpiW / 2, kpiY + 46);
  ctx.font = `800 66px ${fontMono}`;
  ctx.fillText(
    isSurvival ? `${result.maxCombo ?? result.scoreCount}連` : `${result.scoreCount}/${result.totalCount}`,
    k2X + kpiW / 2,
    kpiY + 126
  );

  // 6. COMPATIBILITY 1-LINE PILL
  const compY = kpiY + kpiH + 26;
  ctx.fillStyle = '#F4FBF8';
  roundRect(ctx, innerX, compY, innerW, 74, 20);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#121A18';
  ctx.stroke();
  ctx.fillStyle = '#047857';
  drawFittedText(
    ctx,
    `💘 相性◎：${arch.bestPartnerName}（${arch.bestPartnerCode}）`,
    cx,
    compY + 46,
    innerW - 36,
    24,
    16,
    '900',
    fontSans
  );

  // 7. BATON-RELAY @MENTION BOX
  const mentionY = compY + 96;
  ctx.fillStyle = '#FDF2F8';
  roundRect(ctx, innerX, mentionY, innerW, 86, 22);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#D61F6E';
  ctx.stroke();
  ctx.fillStyle = '#BE185D';
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillText(
    isSurvival
      ? '🔥 この記録を超えてほしい友達 ▶ @____________'
      : '⚔️ 次に診断してほしい友達 ▶ @____________',
    cx,
    mentionY + 52,
    innerW - 32
  );

  // 8. CLEAN FOOTER WITH NICKNAME + REAL QR
  const footY = cardY + cardH - 160;
  const qrSize = 122;
  drawQrCode(ctx, buildChallengeUrl(result, avatarStyle), innerX + innerW - qrSize, footY, qrSize);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#121A18';
  drawFittedText(
    ctx,
    `🪪 ${result.nickname}`,
    innerX,
    footY + 42,
    innerW - qrSize - 24,
    30,
    20,
    '900',
    fontSans
  );
  ctx.fillStyle = '#526560';
  ctx.font = `800 19px ${fontSans}`;
  ctx.fillText('リンク・QRから1分で無料診断＆免許証発行！', innerX, footY + 78, innerW - qrSize - 24);
  ctx.fillStyle = '#121A18';
  ctx.font = `800 18px ${fontMono}`;
  ctx.fillText(`${getShortShareDisplayUrl()}  #Z世代検定2026`, innerX, footY + 112, innerW - qrSize - 24);

  return canvasToAsset(canvas, `genz-story-916-${arch.code}-${result.purity}pct.png`);
}
