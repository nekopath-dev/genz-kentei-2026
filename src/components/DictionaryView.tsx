import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  CheckCircle,
  ClockCounterClockwise,
  Crown,
  Fire,
  Gift,
  Lock,
  MagnifyingGlass,
  ShareNetwork,
  Sparkle,
  Star,
  Trophy,
  X,
} from '@phosphor-icons/react';
import { GAP_TOP10, TOP30_RANKING, TREND_DICTIONARY } from '../data/rankings';
import { GENZ_ARCHETYPES, GenZArchetype } from '../data/archetypes';
import { RARITY_META, Rarity, TREND_CARDS, TrendCard } from '../data/cards';
import { getSiteBaseUrl } from '../utils/siteUrl';
import { AvatarStyleMode, CollectionState, PlayMode, ResultHistoryEntry } from '../utils/storage';
import { playTap } from '../utils/sound';
import { trackEvent } from '../utils/analytics';
import { Modal } from './Modal';
import { CompleteCelebrationModal } from './CompleteCelebrationModal';
import { ArchetypeAvatar } from './ArchetypeAvatar';
import { TrendCardArt } from './TrendCardArt';

export type DictTab = 'binder' | 'types' | 'history' | 'words' | 'gap' | 'top30';

function getBasicUnlockHint(a: GenZArchetype): string {
  if (a.unlockHint) return a.unlockHint;
  if (a.id === 'algo-god') return '純度95%以上で解放';
  if (a.id === 'healthy-fossil') return '純度29%以下で解放';
  if (a.group === 'god') return '純度72〜94%帯 × 得意界隈で解放';
  if (a.group === 'active') return '純度50〜71%帯 × 得意界隈で解放';
  return '純度30〜49%帯 × 得意界隈で解放';
}

const HISTORY_MODE_LABEL: Record<PlayMode, string> = {
  standard: 'ガチ10問',
  hard: '裏・激ムズ',
  daily: '今日の10問',
  survival: 'サバイバル',
  news: '2026ニュース',
};

function formatHistoryDate(iso: string): string {
  try {
    const d = new Date(iso);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  } catch {
    return '';
  }
}

interface DictionaryViewProps {
  nickname: string;
  collection: CollectionState;
  history: ResultHistoryEntry[];
  discoveredTypeIds: string[];
  avatarStyle: AvatarStyleMode;
  initialTab?: DictTab;
  onEquipCard: (cardId: string | null) => void;
  onOpenHistoryResult: (entry: ResultHistoryEntry) => void;
  onOpenGacha: () => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  nickname,
  collection,
  history,
  discoveredTypeIds,
  avatarStyle,
  initialTab = 'binder',
  onEquipCard,
  onOpenHistoryResult,
  onOpenGacha,
  onBack,
  onToast,
}) => {
  const [tab, setTab] = useState<DictTab>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [query, setQuery] = useState('');
  const [selectedCard, setSelectedCard] = useState<TrendCard | null>(null);
  const [secretModalOpen, setSecretModalOpen] = useState(false);

  // Sync tab when parent requests a specific tab (e.g., "全ランキングを見る" -> top30!)
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const ownedSet = new Set(collection.ownedIds);
  const completePct = Math.round((ownedSet.size / TREND_CARDS.length) * 100);
  const discoveredTypeSet = new Set(discoveredTypeIds);
  const basicArchetypes = GENZ_ARCHETYPES.filter((a) => !a.isLimited);
  const limitedArchetypes = GENZ_ARCHETYPES.filter((a) => Boolean(a.isLimited));
  const basicFoundCount = basicArchetypes.filter((a) => discoveredTypeSet.has(a.id)).length;
  const limitedFoundCount = limitedArchetypes.filter((a) => discoveredTypeSet.has(a.id)).length;
  const totalTypesFound = basicFoundCount + limitedFoundCount;
  const typeCompletePct = Math.round((totalTypesFound / GENZ_ARCHETYPES.length) * 100);
  const equippedCard = collection.equippedCardId
    ? TREND_CARDS.find((c) => c.id === collection.equippedCardId) ?? null
    : null;

  const filteredCards = TREND_CARDS.filter((c) => rarityFilter === 'ALL' || c.rarity === rarityFilter);

  const filteredWords = TREND_DICTIONARY.filter(
    (item) =>
      !query.trim() ||
      item.word.toLowerCase().includes(query.toLowerCase()) ||
      item.meaning.toLowerCase().includes(query.toLowerCase()) ||
      item.department.toLowerCase().includes(query.toLowerCase())
  );

  const handleShareCardX = (card: TrendCard) => {
    playTap();
    const url = getSiteBaseUrl();
    const text = [
      `【Z世代トレンド図鑑2026】`,
      `${card.emoji} [${card.rarity}] ${card.item.name}（${card.rankDisplay}）コレクション中！`,
      `トレカ図鑑コンプ ${completePct}%（${ownedSet.size}/${TREND_CARDS.length}）👇`,
      url,
      '',
      `#Z世代検定2026`,
    ].join('\n');
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="neo-card" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              playTap();
              onBack();
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" /> 戻る
          </button>
          <span className="sticker-tag" style={{ background: '#121A18', color: '#4ADEAA' }}>
            トレカ図鑑 {ownedSet.size}/{TREND_CARDS.length}（{completePct}%）
          </span>
        </div>
        <h1 className="display-font" style={{ margin: '0 0 6px', fontSize: 22 }}>
          コレクション＆トレンド辞典
        </h1>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
          トレカ図鑑（No.01〜30）・24タイプ図鑑・ワード辞典・ランキング・診断履歴をまとめてチェックできます。
        </p>
      </section>

      <div
        role="tablist"
        aria-label="コレクション・辞典タブ"
        className="dict-tab-bar"
        onKeyDown={(e) => {
          const tabOrder: DictTab[] = ['binder', 'types', 'words', 'gap', 'top30', 'history'];
          const curIdx = tabOrder.indexOf(tab);
          let nextIdx = -1;
          if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % tabOrder.length;
          else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + tabOrder.length) % tabOrder.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabOrder.length - 1;
          if (nextIdx >= 0) {
            e.preventDefault();
            playTap();
            setTab(tabOrder[nextIdx]);
            const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
            btns[nextIdx]?.focus();
          }
        }}
      >
        {[
          { id: 'binder' as const, label: 'トレカ図鑑' },
          { id: 'types' as const, label: `タイプ図鑑 (${totalTypesFound}/24)` },
          { id: 'words' as const, label: 'ワード辞典' },
          { id: 'gap' as const, label: '世代差TOP10' },
          { id: 'top30' as const, label: '総合TOP30' },
          { id: 'history' as const, label: `診断履歴 (${history.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '10px 6px' }}
            onClick={() => {
              playTap();
              trackEvent(`dict_tab_${t.id}`);
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: 24-Type Archetype Dex (16 Basic + 8 Limited Secret Types!) */}
      {tab === 'types' && (
        <section role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="neo-card" style={{ padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
                <Sparkle size={18} color="var(--pink-btn)" weight="fill" aria-hidden="true" />
                <span>全24タイプ図鑑（発見済 {totalTypesFound}/{GENZ_ARCHETYPES.length}）</span>
              </div>
              <span className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--green-text)' }}>
                基本 {basicFoundCount}/16 ・ 限定 {limitedFoundCount}/8
              </span>
            </div>
            <div className="bar-track" style={{ height: 10 }}>
              <div
                className="bar-fill"
                style={{
                  width: `${Math.max(typeCompletePct, totalTypesFound > 0 ? 4 : 0)}%`,
                  background: 'linear-gradient(90deg, #4ADEAA 0%, #D61F6E 100%)',
                }}
              />
            </div>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
              基本16タイプに加え、「裏・激ムズ」「サバイバル」「今日の10問」「神速早押し」だけで解放される<strong>限定8タイプ</strong>を収録！
            </p>
          </div>

          {/* Section 1: 8 Limited / Secret Types first? No — Basic 16 then Limited 8 OR Limited 8 highlighted cleanly! Let's show Limited 8 first OR Basic 16 then Limited 8. Showing Limited 8 right at the top makes the brand-new secret challenges instantly visible & exciting! */}
          <div className="neo-card" style={{ padding: '16px 15px', display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14.5 }}>
                <Crown size={17} color="#D97706" weight="fill" aria-hidden="true" />
                <span>限定・シークレット（8タイプ）</span>
              </div>
              <span className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--pink-text)' }}>
                {limitedFoundCount} / {limitedArchetypes.length} 解放
              </span>
            </div>
            <div className="type-dex-grid">
              {limitedArchetypes.map((a) => {
                const found = discoveredTypeSet.has(a.id);
                return (
                  <article
                    key={a.id}
                    className={`type-dex-card ${found ? 'discovered' : 'locked'} is-limited`}
                    style={found ? { borderTopColor: a.primaryColor } : undefined}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                      <span
                        className="type-dex-limited-pill"
                        style={{ background: found ? '#121A18' : 'var(--surface-soft)', color: found ? '#FDE68A' : 'var(--pink-text)' }}
                      >
                        ✨ {a.limitedBadge ?? '限定'}
                      </span>
                      <span
                        className="mono-font"
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          padding: '2px 7px',
                          borderRadius: 6,
                          background: found ? a.primaryColor : 'var(--surface-soft)',
                          color: found ? '#FFFFFF' : 'var(--ink-muted)',
                        }}
                      >
                        {found ? a.code : '????'}
                      </span>
                    </div>

                    {found ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 2 }}>
                          <ArchetypeAvatar archetype={a} size={62} avatarStyle={avatarStyle} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.3 }}>
                              {a.name}
                            </div>
                            <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--pink-text)', lineHeight: 1.4, marginTop: 2 }}>
                              {a.tagline}
                            </div>
                          </div>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                          {a.bio}
                        </p>
                        <div style={{ marginTop: 'auto', paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.28)', fontSize: 11.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ color: 'var(--green-text)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <CheckCircle size={13} weight="fill" aria-hidden="true" />
                            発見済
                          </span>
                          <span style={{ color: 'var(--ink-muted)' }}>{a.unlockHint}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 900, color: 'var(--ink-muted)', marginTop: 4 }}>
                          <Lock size={16} aria-hidden="true" />
                          <span>？？？</span>
                        </div>
                        <div className="type-dex-hint">
                          解放条件：{a.unlockHint}
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          <div className="neo-card" style={{ padding: '16px 15px', display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14.5 }}>
                <Trophy size={17} color="var(--green-text)" aria-hidden="true" />
                <span>基本タイプ（16タイプ）</span>
              </div>
              <span className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--green-text)' }}>
                {basicFoundCount} / {basicArchetypes.length} 解放
              </span>
            </div>
            <div className="type-dex-grid">
              {basicArchetypes.map((a, idx) => {
                const found = discoveredTypeSet.has(a.id);
                return (
                  <article
                    key={a.id}
                    className={`type-dex-card ${found ? 'discovered' : 'locked'}`}
                    style={found ? { borderTopColor: a.primaryColor } : undefined}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span className="mono-font" style={{ fontSize: 11, fontWeight: 900, color: 'var(--ink-muted)' }}>
                        No.{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className="mono-font"
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          padding: '2px 7px',
                          borderRadius: 6,
                          background: found ? a.primaryColor : 'var(--surface-soft)',
                          color: found ? '#FFFFFF' : 'var(--ink-muted)',
                        }}
                      >
                        {found ? a.code : '????'}
                      </span>
                    </div>

                    {found ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 2 }}>
                          <ArchetypeAvatar archetype={a} size={60} avatarStyle={avatarStyle} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: 14.5, fontWeight: 900, lineHeight: 1.3 }}>
                              {a.name}
                            </div>
                            <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--pink-text)', lineHeight: 1.4, marginTop: 2 }}>
                              {a.tagline}
                            </div>
                          </div>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                          {a.bio}
                        </p>
                        <div style={{ marginTop: 'auto', paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.28)', fontSize: 11.5, fontWeight: 800, color: 'var(--green-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle size={13} weight="fill" aria-hidden="true" />
                          <span>発見済 ／ 相性◎ {a.bestPartnerName}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 14.5, fontWeight: 900, color: 'var(--ink-muted)', marginTop: 2 }}>
                          <Lock size={15} aria-hidden="true" />
                          <span>？？？</span>
                        </div>
                        <div className="type-dex-hint">
                          ヒント：{getBasicUnlockHint(a)}
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Result History (Re-open ANY past diagnosis screen, analysis & share card!) */}
      {tab === 'history' && (
        <section role="tabpanel" className="neo-card" style={{ padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15 }}>
              <ClockCounterClockwise size={18} color="var(--pink-btn)" aria-hidden="true" />
              <span>これまでの診断履歴（最新20件）</span>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              タップで結果画面・免許証を再表示
            </span>
          </div>

          {history.length === 0 ? (
            <div className="soft-panel" style={{ textAlign: 'center', padding: '26px 14px' }}>
              <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 6 }}>まだ診断履歴がありません</div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                検定を1回クリアすると、ここからいつでも結果画面や免許証を呼び出せます。
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {history.map((entry, idx) => {
                const r = entry.result;
                const isSurv = r.mode === 'survival';
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className="history-row-btn"
                    onClick={() => {
                      playTap();
                      trackEvent('dict_history_reopen', { history_mode: r.mode });
                      onOpenHistoryResult(entry);
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        {idx === 0 && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 900,
                              background: 'var(--pink-btn)',
                              color: '#FFFFFF',
                              padding: '1px 7px',
                              borderRadius: 999,
                            }}
                          >
                            最新
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 900,
                            background: '#121A18',
                            color: '#4ADEAA',
                            padding: '2px 7px',
                            borderRadius: 6,
                          }}
                        >
                          {HISTORY_MODE_LABEL[r.mode]}
                        </span>
                        <span className="mono-font" style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-muted)' }}>
                          {formatHistoryDate(entry.playedAt)}
                        </span>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.3 }}>
                        {r.archetype.name}
                        <span className="mono-font" style={{ fontSize: 11.5, marginLeft: 6, color: 'var(--ink-muted)' }}>
                          ({r.archetype.code})
                        </span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)', marginTop: 2 }}>
                        <span data-clarity-mask="true">{r.nickname}</span> ／ {r.grade} ／ {isSurv ? `🔥 ${r.survivalStreak ?? r.scoreCount}問突破` : `${r.scoreCount}/${r.totalCount}問正解`}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-muted)' }}>
                          {isSurv ? '突破数' : 'Z世代純度'}
                        </div>
                        <div className="mono-font" style={{ fontSize: 19, fontWeight: 900, color: 'var(--green-text)', lineHeight: 1.1 }}>
                          {isSurv ? `${r.survivalStreak ?? r.scoreCount}問` : `${r.purity}%`}
                        </div>
                      </div>
                      <ArrowRight size={17} aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 1: Sequential No.01-30 Trading Card Binder with Owned Counts */}
      {tab === 'binder' && (
        <section role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Secret 30/30 Complete Celebration Banner! */}
          {ownedSet.size >= TREND_CARDS.length && (
            <div className="secret-complete-banner">
              <div style={{ fontWeight: 900, fontSize: 13.5 }}>
                <Crown size={16} weight="fill" style={{ verticalAlign: 'middle', marginRight: 5 }} aria-hidden="true" />
                全30種コンプリート達成！隠し演出＆記念画像を解放済み
              </div>
              <button
                type="button"
                className="neo-btn neo-btn-dark neo-btn-sm"
                style={{ width: 'auto' }}
                onClick={() => {
                  playTap();
                  setSecretModalOpen(true);
                }}
              >
                隠し演出＆シェア画像を開く
              </button>
            </div>
          )}

          {/* Persistent Equipped Card Banner */}
          <div className="equipped-banner" aria-label="現在免許証に装着中のカード">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: equippedCard ? RARITY_META[equippedCard.rarity].frameBg : 'var(--card-bg)',
                  border: '2px solid var(--ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {equippedCard ? equippedCard.emoji : '🪪'}
              </span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--ink-muted)' }}>
                  現在の免許証デコ装着中（結果カードの枠＆写真に反映）
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                  {equippedCard ? (
                    <>
                      [{equippedCard.rarity}] {equippedCard.item.name}
                      <span style={{ marginLeft: 6, fontSize: 11.5, color: 'var(--green-text)' }}>
                        {RARITY_META[equippedCard.rarity].equipEffectShort}
                      </span>
                    </>
                  ) : (
                    <span style={{ color: 'var(--ink-muted)' }}>未装着（所持カードをタップして免許証に装着できます）</span>
                  )}
                </div>
              </div>
            </div>
            {equippedCard && (
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 32, padding: '4px 10px', fontSize: 11.5 }}
                onClick={() => {
                  playTap();
                  onEquipCard(null);
                  onToast('免許証のデコ装着を外しました');
                }}
              >
                外す
              </button>
            )}
          </div>

          <div className="neo-card" style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['ALL', 'LR', 'UR', 'SSR', 'SR', 'R'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    playTap();
                    setRarityFilter(r);
                  }}
                  style={{
                    minHeight: 34,
                    padding: '4px 11px',
                    borderRadius: 999,
                    border: '2px solid var(--ink)',
                    background: rarityFilter === r ? 'var(--lime)' : 'var(--surface-soft)',
                    color: rarityFilter === r ? '#121A18' : 'var(--ink)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  {r === 'ALL' ? 'すべて' : r}
                </button>
              ))}
            </div>

            {ownedSet.size >= TREND_CARDS.length ? (
              <button
                type="button"
                className="neo-btn neo-btn-dark neo-btn-sm"
                style={{ width: 'auto' }}
                onClick={() => {
                  playTap();
                  setSecretModalOpen(true);
                }}
              >
                <Crown size={16} aria-hidden="true" />
                <span>コンプ記念証を見る</span>
              </button>
            ) : (
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ width: 'auto' }}
                onClick={onOpenGacha}
              >
                <Gift size={16} aria-hidden="true" />
                <span>ガチャで未所持を狙う</span>
              </button>
            )}
          </div>

          <div className="binder-grid">
            {filteredCards.map((card) => {
              const owned = ownedSet.has(card.id);
              const count = collection.cardCounts[card.id] ?? (owned ? 1 : 0);
              const isHoloDupe = owned && count >= 3;
              const meta = RARITY_META[card.rarity];
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`tcg-card ${owned ? '' : 'locked'} ${isHoloDupe ? 'is-holo-dupe' : ''}`}
                  style={owned ? { background: meta.frameBg } : undefined}
                  onClick={() => {
                    playTap();
                    if (owned) setSelectedCard(card);
                    else onOpenGacha();
                  }}
                >
                  <div className="tcg-card-inner">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <span
                          className="mono-font"
                          style={{
                            background: owned ? meta.badgeBg : '#666',
                            color: owned ? meta.badgeText : '#fff',
                            fontSize: 10.5,
                            fontWeight: 900,
                            padding: '2px 7px',
                            borderRadius: 6,
                          }}
                        >
                          {card.rarity}
                        </span>
                        {isHoloDupe && (
                          <span className="mono-font holo-dupe-pill" title="3枚以上ダブりでホロ仕様に進化！">
                            ✨HOLO
                          </span>
                        )}
                      </div>
                      <span className="mono-font" style={{ fontSize: 10.5, fontWeight: 800, color: equippedCard?.id === card.id ? 'var(--pink-text)' : 'var(--ink-muted)' }}>
                        {equippedCard?.id === card.id ? '★装着中' : card.serial}
                      </span>
                    </div>

                    <div
                      className="tcg-art-box"
                      style={{
                        background: owned ? 'transparent' : 'transparent',
                      }}
                    >
                      {owned ? (
                        <TrendCardArt card={card} size={62} />
                      ) : (
                        <Lock size={24} color="#888" aria-hidden="true" />
                      )}
                    </div>

                    <div style={{ fontWeight: 900, fontSize: 12.5, lineHeight: 1.32, textAlign: 'center', minHeight: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {owned ? card.item.name : '？？？'}
                    </div>

                    <div
                      className="mono-font"
                      style={{
                        marginTop: 5,
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: owned ? 'var(--green-text)' : 'var(--ink-muted)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: '1px dashed rgba(128,128,128,0.24)',
                        paddingTop: 4,
                      }}
                    >
                      <span>{owned ? card.rankDisplay : '未解放'}</span>
                      <span>{owned ? `×${count}` : 'ガチャ'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: Words */}
      {tab === 'words' && (
        <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <MagnifyingGlass
              size={17}
              aria-hidden="true"
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
            />
            <input
              type="search"
              aria-label="トレンドワードを検索"
              className="neo-input"
              style={{ paddingLeft: 38, paddingRight: query ? 44 : 14 }}
              placeholder="ワード検索（例：ドパガキ、クイヤ、メイク…）"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="検索キーワードをクリア"
                onClick={() => setQuery('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '1.5px solid var(--ink-muted)',
                  background: 'var(--surface-soft)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--ink)',
                }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {filteredWords.length === 0 ? (
            <div className="neo-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
              <p style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 800 }}>
                「{query}」に一致するワードが見つかりませんでした
              </p>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ maxWidth: 220, margin: '0 auto' }}
                onClick={() => setQuery('')}
              >
                検索をリセット
              </button>
            </div>
          ) : (
            <div className="dict-grid-2">
              {filteredWords.map((item) => (
                <article key={item.id} className="neo-card" style={{ padding: '14px 15px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>{item.word}</h2>
                    <span className="sticker-tag" style={{ background: 'var(--lime)', color: '#141414', fontSize: 11, padding: '2px 8px', flexShrink: 0 }}>
                      {item.department}
                    </span>
                  </div>

                  <div className="mono-font" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, fontWeight: 800, marginBottom: 8, color: 'var(--ink-muted)' }}>
                    <span style={{ color: 'var(--green-text)' }}>Z世代回答 {item.genZRate}%</span>
                    <span>上世代 {item.olderRate}%</span>
                    <span style={{ color: 'var(--pink-text)' }}>差 +{item.gapPt}pt</span>
                  </div>

                  <p className="body-copy" style={{ margin: 0 }}>{item.meaning}</p>

                  {item.example && (
                    <div className="soft-panel" style={{ marginTop: 9, padding: '8px 10px', fontSize: 12.5, fontWeight: 700 }}>
                      用例：{item.example}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Gap TOP 10 */}
      {tab === 'gap' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
            <Fire size={19} color="var(--pink-btn)" aria-hidden="true" />
            <span>ジェネレーションギャップ TOP10</span>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            「2026年に流行ったと思う」回答率の差トップ10（Z世代412名・上世代702名調査／バーは0〜100%実尺表示）
          </p>
          <div className="dict-grid-2">
            {GAP_TOP10.map((item) => (
              <div key={item.name} className="soft-panel" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ fontWeight: 900, fontSize: 14.5 }}>
                    <span className="mono-font" style={{ marginRight: 6, color: 'var(--pink-text)' }}>
                      #{item.rank}
                    </span>
                    {item.name}
                    {item.sub && <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 5 }}>({item.sub})</span>}
                  </div>
                  <span className="mono-font" style={{ background: '#121A18', color: '#4ADEAA', padding: '2px 8px', borderRadius: 8, fontSize: 12, fontWeight: 800 }}>
                    +{item.gapPt}pt
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800 }}>
                  <span style={{ width: 52 }}>Z世代</span>
                  <div className="bar-track" style={{ height: 9, flex: 1 }}>
                    <div className="bar-fill" style={{ width: `${Math.min(100, item.genZRate)}%`, background: '#10B981' }} />
                  </div>
                  <span className="mono-font" style={{ width: 46, textAlign: 'right', color: 'var(--green-text)' }}>{item.genZRate}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800, marginTop: 4 }}>
                  <span style={{ width: 52, color: 'var(--ink-muted)' }}>上世代</span>
                  <div className="bar-track" style={{ height: 9, flex: 1 }}>
                    <div className="bar-fill" style={{ width: `${Math.min(100, item.olderRate)}%`, background: '#94A3B8' }} />
                  </div>
                  <span className="mono-font" style={{ width: 46, textAlign: 'right', color: 'var(--ink-muted)' }}>{item.olderRate}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Overall TOP 30 */}
      {tab === 'top30' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
            <Trophy size={18} color="#B87A00" aria-hidden="true" />
            <span>総合ヒットトレンドランキング TOP30（「流行った」回答率）</span>
          </div>
          <div className="dict-grid-2">
            {TOP30_RANKING.map((item, idx) => (
              <div key={`${idx}-${item.name}`} className="soft-panel" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 900, fontSize: 14.5 }}>
                    <span className="mono-font" style={{ display: 'inline-block', minWidth: 36, color: item.rank <= 3 ? 'var(--pink-text)' : 'inherit' }}>
                      {item.rank}位
                    </span>
                    {item.name}
                    {item.sub && <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 5 }}>({item.sub})</span>}
                  </div>
                  <span className="mono-font" style={{ fontWeight: 900, fontSize: 13.5, color: 'var(--green-text)', flexShrink: 0 }}>
                    {item.genZRate}%
                  </span>
                </div>
                <div className="body-copy" style={{ fontSize: 12.5, marginTop: 4 }}>
                  {item.shortDesc}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Portal Modal: Binder Card Detail */}
      <Modal
        open={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        ariaLabelledBy="binder-card-title"
      >
        {selectedCard && (
          <>
            <div
              className="holo-wrap"
              style={{
                background: RARITY_META[selectedCard.rarity].frameBg,
                border: '3px solid #141414',
                borderRadius: 18,
                padding: 10,
                marginBottom: 14,
              }}
            >
              <div style={{ background: '#FFFFFF', color: '#141414', borderRadius: 12, padding: '14px', border: '2px solid #141414' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    className="mono-font"
                    style={{
                      background: RARITY_META[selectedCard.rarity].badgeBg,
                      color: RARITY_META[selectedCard.rarity].badgeText,
                      padding: '3px 10px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    {RARITY_META[selectedCard.rarity].label}
                  </span>
                  <span className="mono-font" style={{ fontSize: 12, fontWeight: 800, color: '#555' }}>
                    {selectedCard.serial} ・ 所持 ×{collection.cardCounts[selectedCard.id] ?? 1}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0 8px' }}>
                  <TrendCardArt card={selectedCard} size={88} />
                </div>
                <h2 id="binder-card-title" style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, textAlign: 'center' }}>
                  {selectedCard.item.name}
                </h2>
                <div className="mono-font" style={{ display: 'flex', justifyContent: 'center', gap: 10, fontSize: 12, fontWeight: 800, marginBottom: 10 }}>
                  <span>総合 {selectedCard.rankDisplay}</span>
                  <span style={{ color: '#007A33' }}>Z世代回答 {selectedCard.item.genZRate}%</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, fontWeight: 500, color: '#222' }}>
                  {selectedCard.item.shortDesc}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className={`neo-btn neo-btn-sm ${collection.equippedCardId === selectedCard.id ? 'neo-btn-yellow' : ''}`}
                onClick={() => {
                  playTap();
                  const already = collection.equippedCardId === selectedCard.id;
                  onEquipCard(already ? null : selectedCard.id);
                  onToast(
                    already
                      ? '免許証のデコ装着を外しました'
                      : `[${selectedCard.rarity}] ${selectedCard.item.name} を免許証に装着！（${RARITY_META[selectedCard.rarity].equipEffectShort}）`
                  );
                }}
              >
                <Star size={15} aria-hidden="true" />
                <span>
                  {collection.equippedCardId === selectedCard.id
                    ? '免許証に装着中！（タップで解除）'
                    : `免許証に装着（${RARITY_META[selectedCard.rarity].equipEffectShort}）`}
                </span>
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <button type="button" className="neo-btn neo-btn-dark neo-btn-sm" onClick={() => handleShareCardX(selectedCard)}>
                  <ShareNetwork size={16} aria-hidden="true" />
                  <span>𝕏 でシェア</span>
                  <ArrowSquareOut size={13} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ width: 'auto', padding: '0 14px' }}
                  onClick={() => setSelectedCard(null)}
                  aria-label="閉じる"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </Modal>
      {/* Secret 30/30 Complete Celebration Modal (Confetti + Image Share!) */}
      <CompleteCelebrationModal
        open={secretModalOpen}
        nickname={nickname}
        totalPulls={collection.totalPulls}
        onClose={() => setSecretModalOpen(false)}
        onToast={onToast}
      />
    </div>
  );
};
