import React from 'react';
import { clearAllAppStorage } from '../utils/storage';

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * 予期しない描画エラー・破損した保存データからの白画面を防止する復旧ガード
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error);
    }
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleResetAndRecover = (): void => {
    clearAllAppStorage();
    try {
      window.history.replaceState(null, '', `${window.location.pathname}#home`);
    } catch {
      // Ignore
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: 'var(--bg, #F2F9F6)',
          color: 'var(--ink, #121A18)',
        }}
      >
        <section
          role="alert"
          style={{
            width: '100%',
            maxWidth: 440,
            background: 'var(--card-bg, #FFFFFF)',
            border: '2.5px solid #121A18',
            borderRadius: 22,
            boxShadow: '6px 6px 0 #121A18',
            padding: '24px 20px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 38 }} aria-hidden="true">
            🛠️
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, lineHeight: 1.35 }}>
            画面の表示中にエラーが発生しました
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 13.5,
              fontWeight: 700,
              lineHeight: 1.65,
              color: 'var(--ink-muted, #4A5B55)',
            }}
          >
            一時的な通信エラー、または端末内の古い保存データとの不整合が起きている可能性があります。再読み込みで直らない場合は、保存データを初期化して復帰できます。
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
            <button
              type="button"
              className="neo-btn"
              onClick={this.handleReload}
              style={{
                width: '100%',
                minHeight: 46,
                borderRadius: 14,
                border: '2.5px solid #121A18',
                background: '#4ADEAA',
                color: '#121A18',
                fontWeight: 900,
                fontSize: 14.5,
                cursor: 'pointer',
              }}
            >
              ページを再読み込みする
            </button>
            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              onClick={this.handleResetAndRecover}
              style={{
                width: '100%',
                minHeight: 42,
                borderRadius: 14,
                border: '2px solid #121A18',
                background: '#FFFFFF',
                color: '#121A18',
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              保存データをリセットして復帰
            </button>
          </div>
        </section>
      </div>
    );
  }
}
