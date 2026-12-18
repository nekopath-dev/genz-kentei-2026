import { AXES } from '../data/rankings';
import { GenZArchetype } from '../data/archetypes';
import { RARITY_META, TrendCard } from '../data/cards';
import { DiagnosisResult, LicenseTier } from './scoring';

export interface RenderedCardAsset {
  blob: Blob;
  objectUrl: string;
  file: File;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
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

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 16タイプ専用のオリジナルY2Kポップ・キャラクターイラストをCanvasベクター描画
 * （OS依存の絵文字崩れゼロ、どの端末でもクッキリ可愛く映える！）
 */
function drawArchetypeMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  archetype: GenZArchetype
) {
  ctx.save();

  // Aura ring
  const aura = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
  aura.addColorStop(0, '#FFFFFF');
  aura.addColorStop(0.65, archetype.accentColor);
  aura.addColorStop(1, archetype.primaryColor);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.055);
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Sparkles around character
  drawSparkle(ctx, cx - r * 0.68, cy - r * 0.56, r * 0.16, '#FFFFFF');
  drawSparkle(ctx, cx + r * 0.66, cy - r * 0.45, r * 0.13, '#FFE600');
  drawSparkle(ctx, cx + r * 0.58, cy + r * 0.56, r * 0.11, '#FFFFFF');

  const headR = r * 0.56;
  const hy = cy + r * 0.08;

  // Motif headgear / ears behind head
  ctx.lineWidth = Math.max(2.5, r * 0.048);
  ctx.strokeStyle = '#141414';

  if (archetype.motif === 'gamepad-cat' || archetype.motif === 'night-owl') {
    // Cat / owl ears
    ctx.fillStyle = archetype.primaryColor;
    ctx.beginPath();
    ctx.moveTo(cx - headR * 0.82, hy - headR * 0.35);
    ctx.lineTo(cx - headR * 0.95, hy - headR * 1.12);
    ctx.lineTo(cx - headR * 0.25, hy - headR * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + headR * 0.82, hy - headR * 0.35);
    ctx.lineTo(cx + headR * 0.95, hy - headR * 1.12);
    ctx.lineTo(cx + headR * 0.25, hy - headR * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype.motif === 'dino-book') {
    // Cute dino spikes
    ctx.fillStyle = '#C8FF2E';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * headR * 0.42, hy - headR * 0.92, headR * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (archetype.motif === 'galaxy-crown' || archetype.motif === 'crown-phone') {
    // Crown on top
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(cx - headR * 0.52, hy - headR * 0.78);
    ctx.lineTo(cx - headR * 0.6, hy - headR * 1.24);
    ctx.lineTo(cx - headR * 0.18, hy - headR * 0.98);
    ctx.lineTo(cx, hy - headR * 1.32);
    ctx.lineTo(cx + headR * 0.18, hy - headR * 0.98);
    ctx.lineTo(cx + headR * 0.6, hy - headR * 1.24);
    ctx.lineTo(cx + headR * 0.52, hy - headR * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype.motif === 'fast-forward' || archetype.motif === 'lightning-bolt') {
    // Lightning antenna
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.moveTo(cx + headR * 0.05, hy - headR * 0.85);
    ctx.lineTo(cx - headR * 0.18, hy - headR * 1.28);
    ctx.lineTo(cx + headR * 0.12, hy - headR * 1.18);
    ctx.lineTo(cx - headR * 0.02, hy - headR * 1.48);
    ctx.lineTo(cx + headR * 0.34, hy - headR * 1.06);
    ctx.lineTo(cx + headR * 0.12, hy - headR * 1.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype.motif === 'donut-sparkle' || archetype.motif === 'mirror-compact') {
    // Cute ribbon bow
    ctx.fillStyle = '#FF2E93';
    ctx.beginPath();
    ctx.ellipse(cx - headR * 0.32, hy - headR * 0.95, headR * 0.32, headR * 0.18, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + headR * 0.32, hy - headR * 0.95, headR * 0.32, headR * 0.18, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.arc(cx, hy - headR * 0.95, headR * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Pop headphones / halo band
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = Math.max(4, r * 0.08);
    ctx.beginPath();
    ctx.arc(cx, hy - headR * 0.05, headR * 1.06, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = archetype.accentColor;
    ctx.lineWidth = Math.max(2.5, r * 0.045);
    ctx.beginPath();
    ctx.roundRect(cx - headR * 1.18, hy - headR * 0.28, headR * 0.26, headR * 0.56, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx + headR * 0.92, hy - headR * 0.28, headR * 0.26, headR * 0.56, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Head blob
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(3, r * 0.052);
  ctx.strokeStyle = '#141414';
  ctx.beginPath();
  ctx.arc(cx, hy, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheek blush
  ctx.fillStyle = 'rgba(255, 46, 147, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - headR * 0.52, hy + headR * 0.18, headR * 0.2, headR * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + headR * 0.52, hy + headR * 0.18, headR * 0.2, headR * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (distinct expressions by group/motif!)
  ctx.fillStyle = '#141414';
  if (archetype.motif === 'radar-glasses' || archetype.motif === 'clock-zen') {
    // Cool Y2K glasses
    ctx.fillStyle = '#141414';
    roundRect(ctx, cx - headR * 0.66, hy - headR * 0.26, headR * 0.54, headR * 0.36, 6);
    ctx.fill();
    roundRect(ctx, cx + headR * 0.12, hy - headR * 0.26, headR * 0.54, headR * 0.36, 6);
    ctx.fill();
    ctx.fillRect(cx - headR * 0.14, hy - headR * 0.14, headR * 0.28, headR * 0.09);
    // White lens gleam
    ctx.fillStyle = archetype.accentColor;
    ctx.fillRect(cx - headR * 0.56, hy - headR * 0.18, headR * 0.16, headR * 0.08);
    ctx.fillRect(cx + headR * 0.22, hy - headR * 0.18, headR * 0.16, headR * 0.08);
  } else if (archetype.motif === 'lightstick' || archetype.motif === 'heart-star') {
    // Starry sparkle eyes
    drawSparkle(ctx, cx - headR * 0.34, hy - headR * 0.08, headR * 0.22, '#141414');
    drawSparkle(ctx, cx + headR * 0.34, hy - headR * 0.08, headR * 0.22, '#141414');
    drawSparkle(ctx, cx - headR * 0.34, hy - headR * 0.08, headR * 0.1, '#FFE600');
    drawSparkle(ctx, cx + headR * 0.34, hy - headR * 0.08, headR * 0.1, '#FFE600');
  } else {
    // Glossy pop eyes
    ctx.beginPath();
    ctx.ellipse(cx - headR * 0.34, hy - headR * 0.08, headR * 0.13, headR * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + headR * 0.34, hy - headR * 0.08, headR * 0.13, headR * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - headR * 0.38, hy - headR * 0.14, headR * 0.055, 0, Math.PI * 2);
    ctx.arc(cx + headR * 0.3, hy - headR * 0.14, headR * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute mouth
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = Math.max(2.5, r * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (archetype.group === 'god') {
    // Big excited grin
    ctx.fillStyle = '#FF2E93';
    ctx.arc(cx, hy + headR * 0.2, headR * 0.22, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype.group === 'retro') {
    // Calm zen smile
    ctx.arc(cx, hy + headR * 0.24, headR * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    // Cat-like "ω" pop smile
    ctx.arc(cx - headR * 0.1, hy + headR * 0.22, headR * 0.1, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + headR * 0.1, hy + headR * 0.22, headR * 0.1, 0, Math.PI);
    ctx.stroke();
  }

  ctx.restore();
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

async function ensureCanvasFonts(result: DiagnosisResult, equippedCard?: TrendCard | null): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = `${result.nickname}${result.grade}${result.title}${result.licenseCondition}${result.kaiwaiName}${result.archetype.name}${result.archetype.tagline}${equippedCard?.item.name ?? ''}Z世代認定免許証優良脳内レシート済検索完全制覇交付有効推し装備タイプ相性天敵`;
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
    grad.addColorStop(0, '#C8FF2E');
    grad.addColorStop(0.5, '#72F194');
    grad.addColorStop(1, '#00C853');
  } else {
    grad.addColorStop(0, '#D8B4FE');
    grad.addColorStop(0.5, '#A78BFA');
    grad.addColorStop(1, '#7C3AED');
  }
  return grad;
}

/**
 * 1. X (Twitter) 最適サイズ 1200x675「Z世代認定免許証 3.0」
 * - 16タイプ専用ベクターマスコット描画＋4文字コード＋ガチャ推しトレカ装着バッジ！
 */
export async function renderLicenseCardAsset(
  result: DiagnosisResult,
  allMastered = false,
  equippedCard: TrendCard | null = null
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(result, equippedCard);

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

  // Background graph paper
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.06)';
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

  // Outer card with hard shadow
  const pad = 32;
  ctx.fillStyle = '#141414';
  roundRect(ctx, pad + 10, pad + 10, W - pad * 2, H - pad * 2, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 28);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Rank-colored header band
  const bandH = 86;
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, bandH, 24);
  ctx.clip();
  ctx.fillStyle = getLicenseBandGradient(ctx, result.licenseTier, pad, pad, W - pad, pad + bandH);
  ctx.fillRect(pad, pad, W - pad * 2, bandH);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.beginPath();
  ctx.moveTo(pad + 420, pad);
  ctx.lineTo(pad + 480, pad);
  ctx.lineTo(pad + 440, pad + bandH);
  ctx.lineTo(pad + 380, pad + bandH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(pad, pad + bandH);
  ctx.lineTo(W - pad, pad + bandH);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  const headerDark = result.licenseTier !== 'fossil';
  ctx.fillStyle = headerDark ? '#141414' : '#FFFFFF';
  ctx.font = `400 32px ${fontDisplay}`;
  ctx.fillText('Z世代認定免許証', pad + 26, pad + 55);

  const tierText = result.licenseTier === 'gold' ? '★ 優良ゴールド免許' : result.licenseTierLabel;
  ctx.font = `900 17px ${fontSans}`;
  const tierW = ctx.measureText(tierText).width + 30;
  ctx.fillStyle = result.licenseTier === 'gold' ? '#141414' : '#FFFFFF';
  roundRect(ctx, pad + 322, pad + 23, tierW, 40, 999);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = result.licenseTier === 'gold' ? '#FFE600' : '#141414';
  ctx.textAlign = 'center';
  ctx.fillText(tierText, pad + 322 + tierW / 2, pad + 49);

  // Archetype 4-letter code + No badge
  const noText = `TYPE:${result.archetype.code} // ${String(result.purity).padStart(3, '0')}`;
  ctx.fillStyle = '#141414';
  roundRect(ctx, W - pad - 246, pad + 21, 222, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 17px ${fontMono}`;
  ctx.fillText(noText, W - pad - 135, pad + 49);
  ctx.textAlign = 'left';

  // Left Column: Custom Mascot Frame + Metrics Box
  const leftX = pad + 30;
  const contentY = pad + bandH + 22;

  ctx.fillStyle = '#FFF7DF';
  roundRect(ctx, leftX, contentY, 248, 260, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Draw crisp custom 16-Type Y2K Vector Mascot!
  drawArchetypeMascot(ctx, leftX + 124, contentY + 104, 72, result.archetype);

  // Nickname & issue date
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, result.nickname, leftX + 124, contentY + 214, 220, 22, 14, '900', fontSans);

  const today = new Date().toLocaleDateString('ja-JP');
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillStyle = '#555555';
  ctx.fillText(`交付 ${today} / 脳内${result.mentalAge}歳`, leftX + 124, contentY + 240);
  ctx.textAlign = 'left';

  // Official Red Stamp at TOP-RIGHT of avatar box
  ctx.save();
  ctx.translate(leftX + 218, contentY + 34);
  ctx.rotate(0.15);
  ctx.fillStyle = 'rgba(200, 0, 100, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C80064';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#C80064';
  ctx.font = `900 15px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(allMastered ? '3冠' : 'Z世代', 0, -3);
  ctx.fillText(allMastered ? '完全制覇' : '認定済', 0, 16);
  ctx.restore();
  ctx.textAlign = 'left';

  // Dark metrics box under avatar
  ctx.fillStyle = '#141414';
  roundRect(ctx, leftX, contentY + 276, 248, 174, 20);
  ctx.fill();
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `700 14px ${fontSans}`;
  ctx.fillText('Z世代純度 / PURITY', leftX + 18, contentY + 305);
  ctx.font = `800 60px ${fontMono}`;
  ctx.fillText(`${result.purity}%`, leftX + 16, contentY + 368);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 15px ${fontSans}`;
  ctx.fillText(`脳内年齢 ${result.mentalAge}歳 ／ 偏差値 ${result.deviation}`, leftX + 18, contentY + 404);
  ctx.fillStyle = '#00D4FF';
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillText(`有効期限: 次の流行が来るまで`, leftX + 18, contentY + 432);

  // Right Column
  const rightX = leftX + 274;
  const rightW = W - pad - 30 - rightX;

  // Code Pill + Grade Pill + Equipped Gacha Card Badge (if equipped!)
  ctx.fillStyle = result.archetype.primaryColor;
  roundRect(ctx, rightX, contentY, 108, 40, 999);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 18px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(result.archetype.code, rightX + 54, contentY + 26);

  const gradeX = rightX + 118;
  ctx.font = `900 18px ${fontSans}`;
  const gradeW = Math.min(260, Math.max(145, ctx.measureText(result.grade).width + 38));
  ctx.fillStyle = result.gradeColor;
  roundRect(ctx, gradeX, contentY, gradeW, 40, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = result.gradeTextColor;
  drawFittedText(ctx, result.grade, gradeX + gradeW / 2, contentY + 26, gradeW - 18, 18, 13, '900', fontSans);

  // Equipped Gacha Card Shiny Badge OR Kaiwai Pill!
  const thirdX = gradeX + gradeW + 10;
  const thirdMaxW = rightX + rightW - thirdX;
  if (equippedCard) {
    const rMeta = RARITY_META[equippedCard.rarity];
    const eqText = `★推し[${equippedCard.rarity}] ${equippedCard.item.name}`;
    const eqGrad = ctx.createLinearGradient(thirdX, contentY, thirdX + thirdMaxW, contentY + 40);
    if (equippedCard.rarity === 'LR') {
      eqGrad.addColorStop(0, '#FF2E93');
      eqGrad.addColorStop(0.5, '#FFE600');
      eqGrad.addColorStop(1, '#00D4FF');
    } else if (equippedCard.rarity === 'UR') {
      eqGrad.addColorStop(0, '#FFE600');
      eqGrad.addColorStop(1, '#FFB800');
    } else {
      eqGrad.addColorStop(0, '#C8FF2E');
      eqGrad.addColorStop(1, '#7BF1A8');
    }
    ctx.fillStyle = eqGrad;
    roundRect(ctx, thirdX, contentY, thirdMaxW, 40, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#141414';
    drawFittedText(ctx, eqText, thirdX + thirdMaxW / 2, contentY + 26, thirdMaxW - 22, 16, 12, '900', fontSans);
    // Subtle decorative sparkle for equipped rare card
    if (rMeta.id === 'LR' || rMeta.id === 'UR') {
      drawSparkle(ctx, thirdX + 14, contentY + 12, 7, '#FFFFFF');
    }
  } else {
    const kwText = `${result.kaiwaiEmoji} ${result.kaiwaiName}`;
    ctx.fillStyle = '#FFE600';
    roundRect(ctx, thirdX, contentY, thirdMaxW, 40, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#141414';
    drawFittedText(ctx, kwText, thirdX + thirdMaxW / 2, contentY + 26, thirdMaxW - 20, 16, 12, '900', fontSans);
  }
  ctx.textAlign = 'left';

  // Archetype Name (Dela Gothic One 400)
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, result.archetype.name, rightX, contentY + 88, rightW, 38, 24, '400', fontDisplay);

  // Tagline
  ctx.fillStyle = '#C80064';
  drawFittedText(ctx, `「${result.archetype.tagline}」`, rightX, contentY + 116, rightW, 17, 13, '900', fontSans);

  // License Condition box
  const condY = contentY + 132;
  const condH = 88;
  ctx.fillStyle = '#F6F5EE';
  roundRect(ctx, rightX, condY, rightW, condH, 16);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.fillStyle = '#C80064';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText('▼ 免許の条件等', rightX + 16, condY + 26);

  ctx.fillStyle = '#141414';
  ctx.font = `700 18px ${fontSans}`;
  const condLines = wrapText(ctx, result.licenseCondition, rightW - 32);
  condLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX + 16, condY + 53 + idx * 24);
  });

  // 5-Axis bars
  const barsY = condY + condH + 22;
  ctx.fillStyle = '#141414';
  ctx.font = `900 16px ${fontSans}`;
  ctx.fillText('▼ 5大界隈シンクロ率', rightX, barsY);

  AXES.forEach((ax, idx) => {
    const rowY = barsY + 14 + idx * 31;
    const val = result.axisScores[ax.key] ?? 0;
    ctx.fillStyle = '#141414';
    ctx.font = `700 16px ${fontSans}`;
    ctx.fillText(`${ax.emoji} ${ax.label}`, rightX, rowY + 16);

    const barX = rightX + 206;
    const barW = rightW - 278;
    ctx.fillStyle = '#ECECE8';
    roundRect(ctx, barX, rowY + 2, barW, 18, 9);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#141414';
    ctx.stroke();

    if (val > 0) {
      ctx.fillStyle = ax.color;
      roundRect(ctx, barX, rowY + 2, Math.max(16, (barW * val) / 100), 18, 9);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#141414';
    ctx.font = `800 16px ${fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${val}%`, rightX + rightW, rowY + 17);
    ctx.textAlign = 'left';
  });

  // Footer
  const footerY = H - pad - 15;
  ctx.fillStyle = '#555555';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillText('出典：サイバーエージェント次世代生活研究所「Z世代ヒットトレンドランキング2026」', leftX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#141414';
  ctx.font = `900 14px ${fontSans}`;
  ctx.fillText('🔍「Z世代検定2026」で検索  #Z世代検定2026', W - pad - 30, footerY);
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
 */
export async function renderReceiptCardAsset(
  result: DiagnosisResult,
  equippedCard: TrendCard | null = null
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(result, equippedCard);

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

  const rx = 68;
  const ry = 196;
  const rw = W - rx * 2;
  const rh = 1188;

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

  const innerX = rx + 42;
  const innerW = rw - 84;
  let y = ry + 66;

  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.font = `400 34px ${fontDisplay}`;
  ctx.fillText('Z-GEN MART 2026', W / 2, y);
  y += 28;
  ctx.font = `700 16px ${fontMono}`;
  ctx.fillText(`*** TYPE: ${result.archetype.code} RECEIPT ***`, W / 2, y);
  y += 24;
  ctx.fillStyle = '#555555';
  const nowStr = new Date().toLocaleDateString('ja-JP');
  ctx.font = `700 15px ${fontMono}`;
  ctx.fillText(`DATE: ${nowStr}  /  ${result.licenseTierLabel}`, W / 2, y);
  y += 22;
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, `CUSTOMER: ${result.nickname}`, W / 2, y, innerW, 17, 13, '800', fontSans);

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

  y += 18;
  drawDash(y);
  y += 42;

  ctx.fillStyle = '#141414';
  ctx.font = `900 28px ${fontSans}`;
  ctx.fillText(`[${result.archetype.code}] ${result.archetype.name}`, W / 2, y, innerW);
  y += 30;
  ctx.fillStyle = '#C80064';
  ctx.font = `900 18px ${fontSans}`;
  const tagLines = wrapText(ctx, result.archetype.tagline, innerW);
  tagLines.slice(0, 2).forEach((line) => {
    ctx.fillText(line, W / 2, y);
    y += 24;
  });

  y += 46;
  ctx.fillStyle = '#141414';
  ctx.font = `800 70px ${fontMono}`;
  ctx.fillText(`${result.purity}%`, W / 2, y);
  y += 28;
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText(`MENTAL AGE: ${result.mentalAge}yo  /  DEV: ${result.deviation}`, W / 2, y);

  y += 22;
  drawDash(y);
  y += 28;

  ctx.textAlign = 'left';
  ctx.font = `800 15px ${fontMono}`;
  ctx.fillStyle = '#666666';
  ctx.fillText('ITEM (2026 TRENDS)', innerX, y);
  ctx.textAlign = 'right';
  ctx.fillText('GAP / RESULT', innerX + innerW, y);
  y += 25;

  result.receiptItems.slice(0, 10).forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = item.hit ? '#141414' : '#8A8A8A';
    ctx.font = `700 17.5px ${fontSans}`;
    const trimmed = item.label.length > 18 ? item.label.slice(0, 17) + '…' : item.label;
    ctx.fillText(trimmed, innerX, y);

    ctx.textAlign = 'right';
    ctx.font = `800 17px ${fontMono}`;
    ctx.fillStyle = item.hit ? '#007A33' : '#999999';
    ctx.fillText(item.rightText, innerX + innerW, y);
    y += 32;
  });

  y += 4;
  drawDash(y);
  y += 30;

  const drawSummaryRow = (left: string, right: string, bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = `${bold ? 900 : 700} ${bold ? 22 : 17.5}px ${fontSans}`;
    ctx.fillText(left, innerX, y);
    ctx.textAlign = 'right';
    ctx.font = `800 ${bold ? 24 : 17.5}px ${fontMono}`;
    ctx.fillText(right, innerX + innerW, y, innerW * 0.62);
    y += bold ? 36 : 29;
  };

  drawSummaryRow(
    equippedCard ? '★推しトレカ装備' : '相性◎パートナー',
    equippedCard ? `[${equippedCard.rarity}] ${equippedCard.item.name}` : `${result.archetype.bestPartnerName} (${result.archetype.bestPartnerCode})`
  );
  drawSummaryRow('ドパガキ税（込）', `${result.purity >= 70 ? '+10% 課税' : '非課税（健康脳）'}`);
  drawSummaryRow('TOTAL Z-PURITY', `${result.purity}.0%`, true);

  y += 4;
  drawDash(y);
  y += 26;

  ctx.fillStyle = '#FFF7DF';
  roundRect(ctx, innerX, y, innerW, 52, 12);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C80064';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText('⚔️ 次に挑戦してほしい友達をメンション ▶  @_____________', W / 2, y + 32);
  y += 68;

  const barW = 420;
  const barX = (W - barW) / 2;
  const seed = result.purity * 13 + result.mentalAge * 7 + result.scoreCount * 31;
  ctx.fillStyle = '#141414';
  let cx = barX;
  for (let i = 0; i < 60 && cx < barX + barW; i++) {
    const w = ((seed + i * 19) % 4) + 2;
    const gap = ((seed + i * 11) % 3) + 2;
    ctx.fillRect(cx, y, w, 48);
    cx += w + gap;
  }
  y += 68;
  ctx.font = `800 15px ${fontSans}`;
  ctx.fillText('🔍「Z世代検定2026」で検索   #Z世代検定2026', W / 2, y);
  y += 22;
  ctx.fillStyle = '#666666';
  ctx.font = `700 12.5px ${fontSans}`;
  ctx.fillText('出典：サイバーエージェント次世代生活研究所 2026', W / 2, y);

  return canvasToAsset(canvas, `genz-receipt-${result.archetype.code}-${result.purity}pct.png`);
}

/**
 * 3. NEW! 正方形 1080x1080「16タイプ・キャラカード（コレクターズトレカ仕様）」
 * - X / Instagramフィード / アイコンに映える16キャラ専用ホログラムカード！
 */
export async function renderArchetypeCardAsset(
  result: DiagnosisResult,
  equippedCard: TrendCard | null = null
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(result, equippedCard);

  const S = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';
  const arch = result.archetype;

  // Holographic foil outer frame
  const foil = ctx.createLinearGradient(0, 0, S, S);
  foil.addColorStop(0, arch.primaryColor);
  foil.addColorStop(0.48, arch.accentColor);
  foil.addColorStop(1, '#00D4FF');
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, S, S);

  // Diagonal shimmer bands
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = -S; i < S * 2; i += 140) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 50, 0);
    ctx.lineTo(i - 220, S);
    ctx.lineTo(i - 270, S);
    ctx.closePath();
    ctx.fill();
  }

  // Inner card panel
  const pad = 44;
  ctx.fillStyle = '#141414';
  roundRect(ctx, pad + 12, pad + 12, S - pad * 2, S - pad * 2, 34);
  ctx.fill();

  ctx.fillStyle = '#FFFDF5';
  roundRect(ctx, pad, pad, S - pad * 2, S - pad * 2, 34);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Top Header Strip
  ctx.fillStyle = '#141414';
  roundRect(ctx, pad + 26, pad + 26, S - (pad + 26) * 2, 74, 20);
  ctx.fill();

  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 22px ${fontMono}`;
  ctx.fillText(`GEN-Z 16 TYPES // 2026`, pad + 50, pad + 71);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFE600';
  ctx.font = `900 22px ${fontSans}`;
  ctx.fillText(`${result.gradeEmoji} ${result.grade}`, S - pad - 50, pad + 72);
  ctx.textAlign = 'left';

  // Big 4-letter code badge + Mascot Portrait
  const centerX = S / 2;
  drawArchetypeMascot(ctx, centerX, 340, 152, arch);

  // Floating 4-letter code pill overlapping bottom of mascot
  ctx.fillStyle = '#141414';
  roundRect(ctx, centerX - 115, 456, 230, 56, 999);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.fillStyle = '#FFE600';
  ctx.font = `800 32px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(arch.code, centerX, 496);

  // Archetype Name & Tagline
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, arch.name, centerX, 578, S - 150, 52, 32, '400', fontDisplay);

  ctx.fillStyle = '#C80064';
  drawFittedText(ctx, `「${arch.tagline}」`, centerX, 622, S - 160, 23, 16, '900', fontSans);

  // 3 Stat Pills
  const statsY = 656;
  const statW = 286;
  const statGap = 20;
  const startX = centerX - (statW * 3 + statGap * 2) / 2;
  const stats = [
    { label: 'Z世代純度', val: `${result.purity}%`, bg: '#141414', fg: '#C8FF2E', lfg: '#FFFFFF' },
    { label: '脳内年齢', val: `${result.mentalAge}歳`, bg: '#FFE600', fg: '#141414', lfg: '#141414' },
    { label: 'Z世代偏差値', val: `${result.deviation}`, bg: '#E0FAFF', fg: '#141414', lfg: '#141414' },
  ];
  stats.forEach((st, i) => {
    const sx = startX + i * (statW + statGap);
    ctx.fillStyle = st.bg;
    roundRect(ctx, sx, statsY, statW, 108, 22);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#141414';
    ctx.stroke();
    ctx.fillStyle = st.lfg;
    ctx.font = `800 18px ${fontSans}`;
    ctx.fillText(st.label, sx + statW / 2, statsY + 34);
    ctx.fillStyle = st.fg;
    ctx.font = `800 44px ${fontMono}`;
    ctx.fillText(st.val, sx + statW / 2, statsY + 86);
  });

  // Bio & Compatibility Box
  const infoX = pad + 34;
  const infoW = S - (pad + 34) * 2;
  const infoY = 788;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, infoX, infoY, infoW, 168, 22);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#141414';
  ctx.font = `700 20px ${fontSans}`;
  const bioLines = wrapText(ctx, arch.bio, infoW - 44);
  bioLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, infoX + 22, infoY + 42 + idx * 30);
  });

  // Bottom strip inside box: Best Partner & Equipped Gacha Card
  ctx.fillStyle = '#555555';
  ctx.font = `800 18px ${fontSans}`;
  ctx.fillText(
    `💘 相性◎：${arch.bestPartnerName} (${arch.bestPartnerCode})   😈 天敵：${arch.frenemyName}`,
    infoX + 22,
    infoY + 114,
    infoW - 44
  );

  const playerLine = equippedCard
    ? `🪪 ${result.nickname}   ★推し装備：[${equippedCard.rarity}] ${equippedCard.item.name}`
    : `🪪 プレイヤー：${result.nickname}   🏷️ ${result.kaiwaiName}`;
  ctx.fillStyle = '#C80064';
  ctx.font = `900 18px ${fontSans}`;
  ctx.fillText(playerLine, infoX + 22, infoY + 148, infoW - 44);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141414';
  ctx.font = `900 18px ${fontSans}`;
  ctx.fillText('🔍「Z世代検定2026」で16タイプ診断！   #Z世代検定2026', centerX, S - pad - 22);

  return canvasToAsset(canvas, `genz-type-${arch.code}-${result.purity}pct.png`);
}
