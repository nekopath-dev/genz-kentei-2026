import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Copy,
  CreditCard,
  Download,
  Receipt,
  RotateCcw,
  Share2,
  Skull,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  buildChallengeUrl,
  buildShareText,
  ChallengeData,
  DiagnosisResult,
} from '../utils/scoring';
import { renderLicenseCardDataUrl, renderReceiptCardDataUrl } from '../utils/shareCard';
import { playFanfare, playTap } from '../utils/sound';
import { RadarChart } from './RadarChart';

interface ResultViewProps {
  result: DiagnosisResult;
  challenge: ChallengeData | null;
  onRetry: () => void;
  onTryHard: () => void;
  onOpenDictionary: () => void;
  onToast: (msg: string) => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  challenge,
  onRetry,
  onTryHard,
  onOpenDictionary,
  onToast,
}) => {
  const [cardTab, setCardTab] = useState<'license' | 'receipt'>('license');
  const [licenseUrl, setLicenseUrl] = useState<string>('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');

  useEffect(() => {
    playFanfare();
    if (result.purity >= 60) {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.55 },
        colors: ['#C8FF2E', '#FF2E93', '#00D4FF', '#FFE600'],
      });
    }

    // Wait briefly for web fonts then render both high-res share images
    const generate = () => {
      setLicenseUrl(renderLicenseCardDataUrl(result));
      setReceiptUrl(renderReceiptCardDataUrl(result));
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(generate).catch(generate);
    } else {
      generate();
    }
  }, [result]);

  const handleDownload = (type: 'license' | 'receipt') => {
    playTap();
    const url = type === 'license' ? licenseUrl : receiptUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download =
      type === 'license'
        ? `genz-license-2026-${result.purity}pct.png`
        : `genz-receipt-2026-${result.purity}pct.png`;
    a.click();
    onToast(
      type === 'license'
        ? '🪪 Z世代免許証を保存しました！Xに貼ろう！'
        : '🧾 脳内レシートを保存しました！ストーリーに貼ろう！'
    );
  };

  const handleShareX = () => {
    playTap();
    const text = buildShareText(result);
    const challengeUrl = buildChallengeUrl(result);
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(challengeUrl)}`;
    window.open(intent, '_blank', 'noopener,noreferrer');
  };

  const handleCopyChallenge = async () => {
    playTap();
    const url = buildChallengeUrl(result);
    const msg = `🔥【Z世代検定2026 挑戦状】\n${result.nickname}の記録：Z世代純度 ${result.purity}%（${result.grade}・脳内年齢${result.mentalAge}歳）\nこれ超えられる？👇\n${url}`;
    try {
      await navigator.clipboard.writeText(msg);
      onToast('⚔️ 友達への挑戦状リンクをコピーしました！');
    } catch {
      onToast('リンクコピーに失敗しました');
    }
  };

  const handleCopyText = async () => {
    playTap();
    try {
      await navigator.clipboard.writeText(buildShareText(result));
      onToast('📋 シェア用テキストをコピーしました！');
    } catch {
      onToast('コピーに失敗しました');
    }
  };

  const challengeDiff = challenge ? result.purity - challenge.purity : null;

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Friend Challenge Result */}
      {challenge && challengeDiff !== null && (
        <div
          className="challenge-banner pop-in"
          style={{
            background:
              challengeDiff > 0
                ? 'linear-gradient(90deg, #00C853 0%, #00A8E8 100%)'
                : challengeDiff === 0
                  ? 'linear-gradient(90deg, #FFB800 0%, #FF6B35 100%)'
                  : 'linear-gradient(90deg, #7B2CBF 0%, #FF2E93 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 900, fontSize: 15 }}>
            <Trophy size={19} />
            {challengeDiff > 0
              ? `勝利！！${challenge.name}さんを +${challengeDiff}% 差で撃破！`
              : challengeDiff === 0
                ? `完全ドロー！${challenge.name}さんと純度シンクロ率100%！`
                : `惜敗…！${challenge.name}さんに ${Math.abs(challengeDiff)}% 差で敗北！`}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
            あなたの結果：{result.purity}% vs {challenge.name}：{challenge.purity}%
          </div>
        </div>
      )}

      {/* Hero Result Card */}
      <section
        className="neo-card"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF0 100%)',
          textAlign: 'center',
          padding: '22px 16px 18px',
        }}
      >
        <div
          className="sticker-tag"
          style={{
            background: result.gradeColor,
            color: '#FFFFFF',
            fontSize: 13,
            padding: '5px 14px',
            marginBottom: 10,
          }}
        >
          {result.gradeEmoji} 認定階級：{result.grade}
        </div>

        <h2 className="display-font" style={{ margin: '0 0 6px', fontSize: 25, lineHeight: 1.28 }}>
          {result.title}
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: 13, fontWeight: 800, color: '#FF2E93' }}>
          {result.subtitle}
        </p>

        {/* Big 3 KPIs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <div
            style={{
              background: '#141414',
              color: '#C8FF2E',
              borderRadius: 16,
              padding: '12px 6px',
              border: '2.5px solid #141414',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fff' }}>Z世代純度</div>
            <div className="mono-font" style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>
              {result.purity}%
            </div>
          </div>

          <div
            style={{
              background: '#FFE600',
              color: '#141414',
              borderRadius: 16,
              padding: '12px 6px',
              border: '2.5px solid #141414',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800 }}>脳内年齢</div>
            <div className="mono-font" style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.15 }}>
              {result.mentalAge}
              <span style={{ fontSize: 14 }}>歳</span>
            </div>
          </div>

          <div
            style={{
              background: '#E0FAFF',
              color: '#141414',
              borderRadius: 16,
              padding: '12px 6px',
              border: '2.5px solid #141414',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800 }}>Z世代偏差値</div>
            <div className="mono-font" style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>
              {result.deviation}
            </div>
          </div>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: 13.5, lineHeight: 1.68, fontWeight: 700, textAlign: 'left' }}>
          {result.comment}
        </p>

        {/* Kaiwai + Compatibility + License Condition */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            textAlign: 'left',
            background: '#FFFDF5',
            border: '2px solid #141414',
            borderRadius: 14,
            padding: '12px',
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 800 }}>
            🏷️ 認定界隈：<strong style={{ fontSize: 14 }}>{result.kaiwaiEmoji} {result.kaiwaiName}</strong>
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 800 }}>
            💘 相性◎の界隈：<strong>{result.bestMatch}</strong>
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 800 }}>
            😈 要注意フレネミー：<strong>{result.frenemyMatch}</strong>
          </div>
          <div
            style={{
              marginTop: 4,
              paddingTop: 8,
              borderTop: '1.5px dashed rgba(20,20,20,0.25)',
              fontSize: 12.5,
              fontWeight: 800,
              color: '#FF2E93',
            }}
          >
            🪪 免許の条件等：{result.licenseCondition}
          </div>
        </div>
      </section>

      {/* Viral Share Image Generator (License Card & Thermal Receipt) */}
      <section className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontWeight: 900, fontSize: 15 }}>📸 シェア用カード自動生成</div>
          <span className="sticker-tag" style={{ fontSize: 10.5, background: '#C8FF2E' }}>
            保存してSNSへ！
          </span>
        </div>

        <div className="tab-row">
          <button
            className={`tab-btn ${cardTab === 'license' ? 'active' : ''}`}
            onClick={() => {
              playTap();
              setCardTab('license');
            }}
          >
            <CreditCard size={15} />
            <span>Z世代免許証 (X向け)</span>
          </button>
          <button
            className={`tab-btn ${cardTab === 'receipt' ? 'active' : ''}`}
            onClick={() => {
              playTap();
              setCardTab('receipt');
            }}
          >
            <Receipt size={15} />
            <span>脳内レシート (縦長)</span>
          </button>
        </div>

        {/* Live Rendered PNG Preview */}
        <div
          style={{
            background: '#F4F4F0',
            border: '2px solid #141414',
            borderRadius: 16,
            padding: 10,
            textAlign: 'center',
          }}
        >
          {cardTab === 'license' && licenseUrl && (
            <img
              src={licenseUrl}
              alt="Z世代認定免許証"
              style={{ width: '100%', borderRadius: 10, display: 'block' }}
            />
          )}
          {cardTab === 'receipt' && receiptUrl && (
            <img
              src={receiptUrl}
              alt="Z世代 脳内レシート"
              style={{
                width: '100%',
                maxWidth: 290,
                margin: '0 auto',
                borderRadius: 10,
                display: 'block',
              }}
            />
          )}
        </div>

        <button className="neo-btn neo-btn-yellow" onClick={() => handleDownload(cardTab)}>
          <Download size={18} />
          <span>
            {cardTab === 'license'
              ? 'この免許証画像を保存する（PNG）'
              : 'この脳内レシートを保存する（ストーリー用）'}
          </span>
        </button>

        {/* SNS Share Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 2 }}>
          <button className="neo-btn neo-btn-dark" onClick={handleShareX}>
            <Share2 size={17} />
            <span>𝕏（Twitter）で結果を晒す</span>
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button className="neo-btn neo-btn-pink neo-btn-sm" onClick={handleCopyChallenge}>
              <Swords size={15} />
              <span>友達に挑戦状を送る</span>
            </button>
            <button className="neo-btn neo-btn-white neo-btn-sm" onClick={handleCopyText}>
              <Copy size={15} />
              <span>結果テキストをコピー</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5-Axis Radar Chart */}
      <section className="neo-card">
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>
          📡 5大界隈シンクロ・レーダー
        </div>
        <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: '#555' }}>
          あなたが強いトレンド領域と、これからキャッチアップすべき界隈が一目でわかる！
        </p>
        <RadarChart scores={result.axisScores} />
      </section>

      {/* Answer / Check Breakdown */}
      <section className="neo-card">
        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 10 }}>
          🧾 今回の診断ログ（スコア {result.scoreCount}/{result.totalCount}）
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {result.receiptItems.map((item, i) => (
            <div
              key={`${item.label}-${i}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '7px 10px',
                borderRadius: 10,
                background: item.hit ? '#F2FFE0' : '#F8F8F8',
                border: '1.5px solid #141414',
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '68%' }}>
                {item.label}
              </span>
              <span
                className="mono-font"
                style={{ color: item.hit ? '#009944' : '#888', fontSize: 12 }}
              >
                {item.rightText}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Next Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {result.mode !== 'hard' && (
          <button className="neo-btn neo-btn-pink" onClick={onTryHard}>
            <Skull size={18} />
            <span>【裏】激ムズ界隈検定（上世代1.4%の壁）に挑戦！</span>
          </button>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          <button className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetry}>
            <RotateCcw size={15} />
            <span>トップへ戻る</span>
          </button>
          <button className="neo-btn neo-btn-cyan neo-btn-sm" onClick={onOpenDictionary}>
            <BookOpen size={15} />
            <span>2026トレンド図鑑</span>
          </button>
        </div>
      </div>
    </div>
  );
};
