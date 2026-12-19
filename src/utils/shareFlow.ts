export type ShareCardKind = 'vs' | 'x' | 'story';

export type NativeSharePayloadMode = 'image-and-text' | 'image-only';
export type ShareClipboardMode = 'full-text' | 'challenge-url';

export interface NativeSharePolicy {
  /** 共有シート（navigator.share）に渡す中身：画像＋文面 または 画像のみ */
  payloadMode: NativeSharePayloadMode;
  /** 共有時にクリップボードへ自動コピーする中身：文面全体 または 挑戦状URLのみ */
  clipboardMode: ShareClipboardMode;
  /** 共有完了・コピー成功時に表示するトースト文言 */
  copiedToast: string;
}

/**
 * カード種別ごとのネイティブ共有・クリップボード方針（1か所で一括切替可能）
 * - 免許証（x）や VS（vs）を「画像だけ」に切り替えたい場合は、
 *   該当エントリの payloadMode を 'image-only' に変更する。
 */
export const NATIVE_SHARE_POLICY: Record<ShareCardKind, NativeSharePolicy> = {
  vs: {
    payloadMode: 'image-and-text',
    clipboardMode: 'full-text',
    copiedToast: '文面をコピーしました。LINEなどでは貼り付けて送れます',
  },
  x: {
    payloadMode: 'image-and-text',
    clipboardMode: 'full-text',
    copiedToast: '文面をコピーしました。LINEなどでは貼り付けて送れます',
  },
  story: {
    payloadMode: 'image-only',
    clipboardMode: 'challenge-url',
    copiedToast: 'URLをコピーしました。リンクスタンプに貼れます',
  },
};

export interface NativeSharePlan {
  payload: ShareData;
  clipboardText: string;
  copiedToast: string;
  fallbackCopiedToast: string;
}

/**
 * 既存の analytics.ts（getDeviceType）と同じブレークポイント（720px未満）でスマホ幅を判定
 */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 720;
}

function stripChallengeUrlLine(fullText: string, challengeUrl: string): string {
  return fullText
    .split('\n')
    .filter((line) => line.trim() !== challengeUrl)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * LINE共有URLを端末幅に応じて組み立てる
 * - スマホ幅（< 720px）：https://line.me/R/share?text=<文面+URL>
 * - PC幅（>= 720px）：https://social-plugins.line.me/lineit/share?url=<挑戦状URL>&text=<URLを除いた文面>
 */
export function buildLineShareUrl(
  fullText: string,
  challengeUrl: string,
  isMobile = isMobileViewport()
): string {
  if (isMobile) {
    return `https://line.me/R/share?text=${encodeURIComponent(fullText)}`;
  }
  const textWithoutUrl = stripChallengeUrlLine(fullText, challengeUrl);
  return `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
    challengeUrl
  )}&text=${encodeURIComponent(textWithoutUrl)}`;
}

/**
 * タブごとの設定（NATIVE_SHARE_POLICY）に従い、
 * navigator.share に渡す payload とクリップボードへ入れる文字列を決定する
 */
export function buildNativeSharePlan(params: {
  kind: ShareCardKind;
  file: File;
  fullText: string;
  challengeUrl: string;
  canShareFiles: boolean;
  title?: string;
}): NativeSharePlan {
  const {
    kind,
    file,
    fullText,
    challengeUrl,
    canShareFiles,
    title = 'Z世代検定 2026',
  } = params;
  const policy = NATIVE_SHARE_POLICY[kind];
  const clipboardText =
    policy.clipboardMode === 'challenge-url' ? challengeUrl : fullText;

  let payload: ShareData;
  if (policy.payloadMode === 'image-only' && canShareFiles) {
    payload = { files: [file] };
  } else if (canShareFiles) {
    payload = { title, text: fullText, files: [file] };
  } else {
    payload = { title, text: fullText };
  }

  const fallbackCopiedToast =
    policy.clipboardMode === 'challenge-url'
      ? '画像を保存＋URLをコピーしました！リンクスタンプに貼れます'
      : '画像を保存＋文面をコピーしました！お好みのSNSにそのまま貼れます';

  return {
    payload,
    clipboardText,
    copiedToast: policy.copiedToast,
    fallbackCopiedToast,
  };
}
