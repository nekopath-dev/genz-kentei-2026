import { AXES } from '../data/rankings';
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

async function ensureCanvasFonts(result: DiagnosisResult): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = `${result.nickname}${result.grade}${result.title}${result.licenseCondition}${result.kaiwaiName}Z世代認定免許証優良脳内レシート済検索完全制覇交付有効`;
  try {
    await Promise.allSettled([
      document.fonts.load('400 36px "Dela Gothic One"', sample),
      document.fonts.load('700 20px "Zen Maru Gothic"', sample),
      document.fonts.load('900 22px "Zen Maru Gothic"', sample),
      document.fonts.load('800 62px "JetBrains Mono"', '0123456789%./+-*ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
    ]);
    await document.fonts.ready;
  } catch {
    // Fallback to loaded/system fonts gracefully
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
 * X (Twitter) 最適サイズ 1200x675「Z世代公式免許証カード 2.0」
 * - ランク別カラー帯（優良ゴールド / 一般ブルー / 初回グリーン / 免許返納・健康脳）
 * - 動的ピル幅・14文字対応・スタンプ非衝突配置・検索窓風フッター
 */
export async function renderLicenseCardAsset(
  result: DiagnosisResult,
  allMastered = false
): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(result);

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
  const bandH = 88;
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, bandH, 24);
  ctx.clip();
  ctx.fillStyle = getLicenseBandGradient(ctx, result.licenseTier, pad, pad, W - pad, pad + bandH);
  ctx.fillRect(pad, pad, W - pad * 2, bandH);
  // Subtle diagonal holographic sheen strips
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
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

  // Header title (Dela Gothic One uses weight 400!)
  const headerDark = result.licenseTier !== 'fossil';
  ctx.fillStyle = headerDark ? '#141414' : '#FFFFFF';
  ctx.font = `400 32px ${fontDisplay}`;
  ctx.fillText('Z世代認定免許証', pad + 26, pad + 56);

  // Tier pill inside header
  const tierText = result.licenseTier === 'gold' ? '★ 優良ゴールド免許' : result.licenseTierLabel;
  ctx.font = `900 17px ${fontSans}`;
  const tierW = ctx.measureText(tierText).width + 32;
  ctx.fillStyle = result.licenseTier === 'gold' ? '#141414' : '#FFFFFF';
  roundRect(ctx, pad + 322, pad + 24, tierW, 40, 999);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = result.licenseTier === 'gold' ? '#FFE600' : '#141414';
  ctx.textAlign = 'center';
  ctx.fillText(tierText, pad + 322 + tierW / 2, pad + 50);

  // License No badge on right
  const noText = `NO.2026-${String(result.purity).padStart(3, '0')}-${result.deviation}`;
  ctx.fillStyle = '#141414';
  roundRect(ctx, W - pad - 236, pad + 22, 212, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 17px ${fontMono}`;
  ctx.fillText(noText, W - pad - 130, pad + 50);
  ctx.textAlign = 'left';

  // Left Column: Avatar box + Metrics box
  const leftX = pad + 30;
  const contentY = pad + bandH + 22;

  ctx.fillStyle = '#FFF7DF';
  roundRect(ctx, leftX, contentY, 244, 260, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Avatar circle
  const avGrad = ctx.createRadialGradient(leftX + 122, contentY + 106, 10, leftX + 122, contentY + 106, 84);
  avGrad.addColorStop(0, '#FFFFFF');
  avGrad.addColorStop(1, result.gradeColor);
  ctx.fillStyle = avGrad;
  ctx.beginPath();
  ctx.arc(leftX + 122, contentY + 106, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.font = '68px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(result.gradeEmoji, leftX + 122, contentY + 129);

  // Nickname (up to 14 chars fitted cleanly!)
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, result.nickname, leftX + 122, contentY + 214, 216, 22, 14, '900', fontSans);

  const today = new Date().toLocaleDateString('ja-JP');
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillStyle = '#555555';
  ctx.fillText(`交付 ${today} / 脳内${result.mentalAge}歳`, leftX + 122, contentY + 240);
  ctx.textAlign = 'left';

  // Red official stamp at TOP-RIGHT of avatar box (zero text collision!)
  ctx.save();
  ctx.translate(leftX + 216, contentY + 34);
  ctx.rotate(0.16);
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

  // Metrics dark box under avatar
  ctx.fillStyle = '#141414';
  roundRect(ctx, leftX, contentY + 276, 244, 174, 20);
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

  // Right Column: Dynamic Pills + Title + Conditions + 5-Axis Bars
  const rightX = leftX + 272;
  const rightW = W - pad - 30 - rightX;

  // Dynamic Grade Pill
  ctx.font = `900 19px ${fontSans}`;
  const gradeW = Math.min(310, Math.max(150, ctx.measureText(result.grade).width + 44));
  ctx.fillStyle = result.gradeColor;
  roundRect(ctx, rightX, contentY, gradeW, 42, 999);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = result.gradeTextColor;
  ctx.textAlign = 'center';
  drawFittedText(ctx, result.grade, rightX + gradeW / 2, contentY + 28, gradeW - 22, 19, 14, '900', fontSans);

  // Dynamic Kaiwai Pill beside Grade Pill
  const kaiwaiText = `${result.kaiwaiEmoji} ${result.kaiwaiName}`;
  const kaiwaiX = rightX + gradeW + 12;
  const kaiwaiMaxW = rightX + rightW - kaiwaiX;
  ctx.font = `900 18px ${fontSans}`;
  const kaiwaiW = Math.min(kaiwaiMaxW, Math.max(200, ctx.measureText(kaiwaiText).width + 36));
  ctx.fillStyle = '#FFE600';
  roundRect(ctx, kaiwaiX, contentY, kaiwaiW, 42, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#141414';
  drawFittedText(ctx, kaiwaiText, kaiwaiX + kaiwaiW / 2, contentY + 28, kaiwaiW - 20, 18, 13, '900', fontSans);
  ctx.textAlign = 'left';

  // Main Title (Dela Gothic One 400, auto-shrink if 2 lines)
  ctx.fillStyle = '#141414';
  ctx.font = `400 34px ${fontDisplay}`;
  let titleLines = wrapText(ctx, result.title, rightW);
  let titleFontSize = 34;
  let titleLineH = 42;
  if (titleLines.length > 1) {
    titleFontSize = 28;
    titleLineH = 35;
    ctx.font = `400 ${titleFontSize}px ${fontDisplay}`;
    titleLines = wrapText(ctx, result.title, rightW);
  }
  titleLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX, contentY + 86 + idx * titleLineH);
  });

  // License Condition box
  const condY = contentY + (titleLines.length > 1 ? 138 : 108);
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
  ctx.font = `700 18.5px ${fontSans}`;
  const condLines = wrapText(ctx, result.licenseCondition, rightW - 32);
  condLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX + 16, condY + 53 + idx * 25);
  });

  // 5-Axis bars (clean spacing above footer!)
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

  // Footer with search discovery cue
  const footerY = H - pad - 15;
  ctx.fillStyle = '#555555';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillText('出典：サイバーエージェント次世代生活研究所「Z世代ヒットトレンドランキング2026」', leftX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#141414';
  ctx.font = `900 14px ${fontSans}`;
  ctx.fillText('🔍「Z世代検定2026」で検索  #Z世代検定2026', W - pad - 30, footerY);
  ctx.textAlign = 'left';

  return canvasToAsset(canvas, `genz-license-2026-${result.purity}pct.png`);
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
 * Instagram ストーリーズ完全対応 900x1600「Z世代 脳内レシート 2.0」
 * - 上部200px・下部230pxをストーリーズUI被り回避のセーフゾーンに確保
 * - ギザギザ同形状シャドウ・友達メンション枠・検索フッター付き
 */
export async function renderReceiptCardAsset(result: DiagnosisResult): Promise<RenderedCardAsset> {
  await ensureCanvasFonts(result);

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

  // Vibrant Y2K story backdrop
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

  // Safe-zone centered receipt (y: 196 .. 1384, height: 1188)
  const rx = 68;
  const ry = 196;
  const rw = W - rx * 2;
  const rh = 1188;

  // Matching zigzag drop shadow (no ugly square corners!)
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

  // Store header
  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.font = `400 34px ${fontDisplay}`;
  ctx.fillText('Z-GEN MART 2026', W / 2, y);
  y += 28;
  ctx.font = `700 16px ${fontMono}`;
  ctx.fillText('*** BRAIN PURITY RECEIPT ***', W / 2, y);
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

  // Grade & Title (wrapped safely!)
  ctx.fillStyle = '#141414';
  ctx.font = `900 28px ${fontSans}`;
  ctx.fillText(`${result.gradeEmoji} ${result.grade}`, W / 2, y);
  y += 32;
  ctx.fillStyle = '#C80064';
  ctx.font = `900 20px ${fontSans}`;
  const titleLines = wrapText(ctx, result.title, innerW);
  titleLines.slice(0, 2).forEach((line) => {
    ctx.fillText(line, W / 2, y);
    y += 26;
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
  y += 30;

  // Itemized lines (compact 10 items)
  ctx.textAlign = 'left';
  ctx.font = `800 15px ${fontMono}`;
  ctx.fillStyle = '#666666';
  ctx.fillText('ITEM (2026 TRENDS)', innerX, y);
  ctx.textAlign = 'right';
  ctx.fillText('GAP / RESULT', innerX + innerW, y);
  y += 26;

  result.receiptItems.slice(0, 10).forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = item.hit ? '#141414' : '#8A8A8A';
    ctx.font = `700 18px ${fontSans}`;
    const trimmed = item.label.length > 18 ? item.label.slice(0, 17) + '…' : item.label;
    ctx.fillText(trimmed, innerX, y);

    ctx.textAlign = 'right';
    ctx.font = `800 17px ${fontMono}`;
    ctx.fillStyle = item.hit ? '#007A33' : '#999999';
    ctx.fillText(item.rightText, innerX + innerW, y);
    y += 33;
  });

  y += 4;
  drawDash(y);
  y += 32;

  const drawSummaryRow = (left: string, right: string, bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = `${bold ? 900 : 700} ${bold ? 22 : 18}px ${fontSans}`;
    ctx.fillText(left, innerX, y);
    ctx.textAlign = 'right';
    ctx.font = `800 ${bold ? 24 : 18}px ${fontMono}`;
    ctx.fillText(right, innerX + innerW, y, innerW * 0.62);
    y += bold ? 36 : 30;
  };

  drawSummaryRow('判定界隈', `${result.kaiwaiEmoji} ${result.kaiwaiName}`);
  drawSummaryRow('ドパガキ税（込）', `${result.purity >= 70 ? '+10% 課税' : '非課税（健康脳）'}`);
  drawSummaryRow('TOTAL Z-PURITY', `${result.purity}.0%`, true);

  y += 4;
  drawDash(y);
  y += 28;

  // Story Mention Box for Viral Tag Chain!
  ctx.fillStyle = '#FFF7DF';
  roundRect(ctx, innerX, y, innerW, 54, 12);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C80064';
  ctx.font = `900 15px ${fontSans}`;
  ctx.fillText('⚔️ 次に挑戦してほしい友達をメンション ▶  @_____________', W / 2, y + 33);
  y += 72;

  // Barcode
  const barW = 420;
  const barX = (W - barW) / 2;
  const seed = result.purity * 13 + result.mentalAge * 7 + result.scoreCount * 31;
  ctx.fillStyle = '#141414';
  let cx = barX;
  for (let i = 0; i < 60 && cx < barX + barW; i++) {
    const w = ((seed + i * 19) % 4) + 2;
    const gap = ((seed + i * 11) % 3) + 2;
    ctx.fillRect(cx, y, w, 52);
    cx += w + gap;
  }
  y += 72;
  ctx.font = `800 15px ${fontSans}`;
  ctx.fillText('🔍「Z世代検定2026」で検索   #Z世代検定2026', W / 2, y);
  y += 22;
  ctx.fillStyle = '#666666';
  ctx.font = `700 12.5px ${fontSans}`;
  ctx.fillText('出典：サイバーエージェント次世代生活研究所 2026', W / 2, y);

  return canvasToAsset(canvas, `genz-receipt-2026-${result.purity}pct.png`);
}
