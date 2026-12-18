/**
 * 公開URL・表示用ホストを一元管理
 * - 本番ビルド時は VITE_SITE_URL（未設定時はデフォルト公開URL）を使用
 * - 開発中の 127.0.0.1 / localhost がシェア画像やQRに絶対に混入しないようにする
 */
const DEFAULT_PUBLIC_ORIGIN = 'https://genz-kentei-2026.pages.dev';

function normalizeOrigin(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.local')
  );
}

export function getSiteBaseUrl(): string {
  const envUrl = import.meta.env.VITE_SITE_URL as string | undefined;
  if (envUrl && envUrl.trim().length > 0) {
    return normalizeOrigin(envUrl);
  }
  if (typeof window !== 'undefined' && !isLocalHostname(window.location.hostname)) {
    const path = window.location.pathname === '/' ? '' : window.location.pathname.replace(/\/+$/, '');
    return `${window.location.origin}${path}`;
  }
  return DEFAULT_PUBLIC_ORIGIN;
}

export function getSiteDisplayUrl(): string {
  return getSiteBaseUrl().replace(/^https?:\/\//, '');
}
