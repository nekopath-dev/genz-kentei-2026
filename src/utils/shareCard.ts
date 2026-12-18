import { AXES } from '../data/rankings';
import { DiagnosisResult } from './scoring';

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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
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

/**
 * X (Twitter) 最適サイズ 1200x675「Z世代公式免許証カード」を生成
 */
export function renderLicenseCardDataUrl(result: DiagnosisResult): string {
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const fontSans = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
  const fontDisplay = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';

  // Background with Y2K graph paper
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
  const pad = 34;
  ctx.fillStyle = '#141414';
  roundRect(ctx, pad + 10, pad + 10, W - pad * 2, H - pad * 2, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 28);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Holographic top bar
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, 92, 24);
  ctx.clip();
  const grad = ctx.createLinearGradient(pad, pad, W - pad, pad + 92);
  grad.addColorStop(0, '#C8FF2E');
  grad.addColorStop(0.5, '#00E5A0');
  grad.addColorStop(1, '#00D4FF');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, W - pad * 2, 92);
  ctx.restore();

  // Header bottom border
  ctx.beginPath();
  ctx.moveTo(pad, pad + 92);
  ctx.lineTo(W - pad, pad + 92);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Header text
  ctx.fillStyle = '#141414';
  ctx.font = `900 34px ${fontDisplay}`;
  ctx.fillText('Z世代認定免許証', pad + 28, pad + 58);

  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText('GEN-Z TREND LICENSE // 2026 EDITION', pad + 356, pad + 55);

  // License No badge
  const noText = `NO. 2026-${String(result.purity).padStart(3, '0')}-${result.deviation}`;
  ctx.fillStyle = '#141414';
  roundRect(ctx, W - pad - 245, pad + 22, 220, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `800 18px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(noText, W - pad - 135, pad + 51);
  ctx.textAlign = 'left';

  // Left column: Photo box + Grade badge
  const leftX = pad + 32;
  const contentY = pad + 118;

  // Avatar photo frame
  ctx.fillStyle = '#FFF5D6';
  roundRect(ctx, leftX, contentY, 240, 260, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Inner holographic circle
  const avGrad = ctx.createRadialGradient(leftX + 120, contentY + 115, 10, leftX + 120, contentY + 115, 95);
  avGrad.addColorStop(0, '#FFFFFF');
  avGrad.addColorStop(1, result.gradeColor);
  ctx.fillStyle = avGrad;
  ctx.beginPath();
  ctx.arc(leftX + 120, contentY + 110, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.font = '76px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(result.gradeEmoji, leftX + 120, contentY + 136);

  // Nickname under avatar
  ctx.fillStyle = '#141414';
  ctx.font = `900 22px ${fontSans}`;
  ctx.fillText(result.nickname.slice(0, 10), leftX + 120, contentY + 224);
  ctx.font = `700 14px ${fontMono}`;
  ctx.fillStyle = '#555555';
  ctx.fillText(`MENTAL AGE: ${result.mentalAge}yo`, leftX + 120, contentY + 246);
  ctx.textAlign = 'left';

  // Red official stamp overlapping bottom-right of avatar
  ctx.save();
  ctx.translate(leftX + 218, contentY + 240);
  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(255, 46, 147, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#FF2E93';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FF2E93';
  ctx.font = `900 18px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText('Z世代', 0, -4);
  ctx.fillText('認定済', 0, 20);
  ctx.restore();
  ctx.textAlign = 'left';

  // Big metrics box under avatar
  ctx.fillStyle = '#141414';
  roundRect(ctx, leftX, contentY + 278, 240, 170, 20);
  ctx.fill();
  ctx.fillStyle = '#C8FF2E';
  ctx.font = `700 15px ${fontSans}`;
  ctx.fillText('Z世代純度 / PURITY', leftX + 20, contentY + 308);
  ctx.font = `900 62px ${fontMono}`;
  ctx.fillText(`${result.purity}%`, leftX + 18, contentY + 372);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 15px ${fontSans}`;
  ctx.fillText(`脳内年齢 ${result.mentalAge}歳 ／ 偏差値 ${result.deviation}`, leftX + 18, contentY + 408);
  ctx.fillStyle = '#00D4FF';
  ctx.font = `700 13.5px ${fontMono}`;
  ctx.fillText(`SCORE ${result.scoreCount}/${result.totalCount}  GAP +${result.avgGapCleared}pt`, leftX + 18, contentY + 432);

  // Right column: Title, Conditions, 5-axis bars
  const rightX = leftX + 272;
  const rightW = W - pad - 32 - rightX;

  // Grade pill
  ctx.fillStyle = result.gradeColor;
  roundRect(ctx, rightX, contentY, 210, 44, 999);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 22px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(result.grade, rightX + 105, contentY + 30);

  // Kaiwai pill
  ctx.fillStyle = '#FFE600';
  roundRect(ctx, rightX + 224, contentY, 346, 44, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#141414';
  ctx.font = `900 19px ${fontSans}`;
  ctx.fillText(`${result.kaiwaiEmoji} ${result.kaiwaiName}`, rightX + 397, contentY + 29);
  ctx.textAlign = 'left';

  // Main Title
  ctx.fillStyle = '#141414';
  ctx.font = `900 38px ${fontDisplay}`;
  const titleLines = wrapText(ctx, result.title, rightW);
  titleLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX, contentY + 94 + idx * 46);
  });

  // Condition box ("免許の条件等")
  const condY = contentY + (titleLines.length > 1 ? 156 : 122);
  ctx.fillStyle = '#F5F7FA';
  roundRect(ctx, rightX, condY, rightW, 96, 16);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.fillStyle = '#FF2E93';
  ctx.font = `900 16px ${fontSans}`;
  ctx.fillText('▼ 免許の条件等', rightX + 18, condY + 28);

  ctx.fillStyle = '#141414';
  ctx.font = `700 20px ${fontSans}`;
  const condLines = wrapText(ctx, result.licenseCondition, rightW - 36);
  condLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, rightX + 18, condY + 58 + idx * 27);
  });

  // 5-Axis bars
  const barsY = condY + 116;
  ctx.fillStyle = '#141414';
  ctx.font = `900 17px ${fontSans}`;
  ctx.fillText('▼ 5大界隈シンクロ率', rightX, barsY);

  AXES.forEach((ax, idx) => {
    const rowY = barsY + 18 + idx * 34;
    const val = result.axisScores[ax.key] ?? 0;
    ctx.fillStyle = '#141414';
    ctx.font = `700 17px ${fontSans}`;
    ctx.fillText(`${ax.emoji} ${ax.label}`, rightX, rowY + 18);

    const barX = rightX + 210;
    const barW = rightW - 285;
    ctx.fillStyle = '#EAEAEA';
    roundRect(ctx, barX, rowY + 3, barW, 20, 10);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#141414';
    ctx.stroke();

    if (val > 0) {
      ctx.fillStyle = ax.color;
      roundRect(ctx, barX, rowY + 3, Math.max(18, (barW * val) / 100), 20, 10);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#141414';
    ctx.font = `800 17px ${fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${val}%`, rightX + rightW, rowY + 19);
    ctx.textAlign = 'left';
  });

  // Footer source credit
  ctx.fillStyle = '#666666';
  ctx.font = `700 13px ${fontSans}`;
  ctx.fillText(
    'データ出典：サイバーエージェント次世代生活研究所「Z世代ヒットトレンドランキング2026」  #Z世代検定2026',
    leftX,
    H - pad - 14
  );

  return canvas.toDataURL('image/png');
}

/**
 * Instagram ストーリーズ最適サイズ 900x1600「Z世代 脳内レシート」を生成
 */
export function renderReceiptCardDataUrl(result: DiagnosisResult): string {
  const W = 900;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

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

  // Subtle diagonal stripes
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 14;
  for (let i = -H; i < W + H; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
  }

  // Receipt paper polygon with zigzag top and bottom
  const rx = 74;
  const ry = 76;
  const rw = W - rx * 2;
  const rh = H - ry * 2;
  const zig = 16;
  const teeth = Math.floor(rw / (zig * 2));
  const step = rw / teeth;

  // Hard drop shadow
  ctx.fillStyle = 'rgba(20, 20, 20, 0.35)';
  ctx.fillRect(rx + 14, ry + 14, rw, rh);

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
  ctx.fillStyle = '#FAF9F2';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  const innerX = rx + 46;
  const innerW = rw - 92;
  let y = ry + 86;

  // Store header
  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.font = `900 42px ${fontDisplay}`;
  ctx.fillText('Z-GEN MART 2026', W / 2, y);
  y += 34;
  ctx.font = `700 20px ${fontMono}`;
  ctx.fillText('*** BRAIN PURITY RECEIPT ***', W / 2, y);
  y += 30;
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillStyle = '#555555';
  const nowStr = new Date().toLocaleDateString('ja-JP');
  ctx.fillText(`DATE: ${nowStr}   CUSTOMER: ${result.nickname}`, W / 2, y);

  // Dashed divider
  const drawDash = (yy: number) => {
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(innerX, yy);
    ctx.lineTo(innerX + innerW, yy);
    ctx.stroke();
    ctx.restore();
  };

  y += 28;
  drawDash(y);
  y += 58;

  // Big Grade & Purity highlight
  ctx.fillStyle = '#141414';
  ctx.font = `900 34px ${fontSans}`;
  ctx.fillText(`${result.gradeEmoji} ${result.grade}`, W / 2, y);
  y += 42;
  ctx.font = `900 24px ${fontSans}`;
  ctx.fillStyle = '#FF2E93';
  ctx.fillText(result.title, W / 2, y);
  y += 78;

  ctx.fillStyle = '#141414';
  ctx.font = `900 84px ${fontMono}`;
  ctx.fillText(`${result.purity}%`, W / 2, y);
  y += 36;
  ctx.font = `700 22px ${fontMono}`;
  ctx.fillText(`MENTAL AGE: ${result.mentalAge}yo  /  DEV: ${result.deviation}`, W / 2, y);

  y += 34;
  drawDash(y);
  y += 42;

  // Itemized lines
  ctx.textAlign = 'left';
  ctx.font = `800 18px ${fontMono}`;
  ctx.fillStyle = '#666666';
  ctx.fillText('ITEM (2026 TRENDS)', innerX, y);
  ctx.textAlign = 'right';
  ctx.fillText('GAP / RESULT', innerX + innerW, y);
  y += 34;

  result.receiptItems.slice(0, 10).forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = item.hit ? '#141414' : '#999999';
    ctx.font = `700 21px ${fontSans}`;
    const trimmed = item.label.length > 18 ? item.label.slice(0, 17) + '…' : item.label;
    ctx.fillText(trimmed, innerX, y);

    ctx.textAlign = 'right';
    ctx.font = `800 20px ${fontMono}`;
    ctx.fillStyle = item.hit ? '#009944' : '#B0B0B0';
    ctx.fillText(item.rightText, innerX + innerW, y);
    y += 44;
  });

  y += 10;
  drawDash(y);
  y += 44;

  // Summary rows
  const drawSummaryRow = (left: string, right: string, bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141414';
    ctx.font = `${bold ? 900 : 700} ${bold ? 26 : 21}px ${fontSans}`;
    ctx.fillText(left, innerX, y);
    ctx.textAlign = 'right';
    ctx.font = `800 ${bold ? 28 : 22}px ${fontMono}`;
    ctx.fillText(right, innerX + innerW, y);
    y += bold ? 46 : 38;
  };

  drawSummaryRow('判定界隈', `${result.kaiwaiEmoji} ${result.kaiwaiName}`);
  drawSummaryRow('相性◎の界隈', result.bestMatch);
  drawSummaryRow('要注意フレネミー', result.frenemyMatch);
  drawSummaryRow('TOTAL Z-PURITY', `${result.purity}.0%`, true);

  y += 10;
  drawDash(y);
  y += 38;

  // License condition note
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141414';
  ctx.font = `700 18px ${fontSans}`;
  const condLines = wrapText(ctx, `【備考】${result.licenseCondition}`, innerW);
  condLines.slice(0, 2).forEach((line) => {
    ctx.fillText(line, W / 2, y);
    y += 28;
  });

  // Barcode
  y += 26;
  const barW = 480;
  const barX = (W - barW) / 2;
  const seed = result.purity * 13 + result.mentalAge * 7 + result.scoreCount * 31;
  ctx.fillStyle = '#141414';
  let cx = barX;
  for (let i = 0; i < 64 && cx < barX + barW; i++) {
    const w = ((seed + i * 19) % 4) + 2;
    const gap = ((seed + i * 11) % 3) + 2;
    ctx.fillRect(cx, y, w, 72);
    cx += w + gap;
  }
  y += 98;
  ctx.font = `700 16px ${fontMono}`;
  ctx.fillText(`* 2026-GENZ-${result.purity}-${result.deviation}-DOPAGAKI *`, W / 2, y);
  y += 28;
  ctx.fillStyle = '#666666';
  ctx.font = `700 14px ${fontSans}`;
  ctx.fillText('出典：サイバーエージェント次世代生活研究所 2026', W / 2, y);

  return canvas.toDataURL('image/png');
}
