import { findArchetypeByCode } from '../src/data/archetypes';

interface RewriterElement {
  setAttribute(name: string, value: string): RewriterElement;
}

interface RewriterHandler {
  element?(element: RewriterElement): void;
}

declare class HTMLRewriter {
  on(selector: string, handlers: RewriterHandler): HTMLRewriter;
  transform(response: Response): Response;
}

interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
}

/**
 * 挑戦状URL（/?t=<4文字タイプコード>）のリンクプレビュー（LINE / X 等）向けに
 * 24タイプ別の固定OGPタグ（og:image / og:title / og:description / twitter:*）へ書き換える。
 *
 * プライバシー＆セキュリティ方針：
 * - URLの ch（ニックネーム）や p（純度）等のユーザー入力値は一切HTMLに出力しない
 * - 24タイプ一覧（src/data/archetypes.ts）に完全一致したコードから引く固定文言・固定画像パスのみ使用
 * - ログ出力・保存・外部送信は一切行わない
 */
export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return context.next();
  }

  const url = new URL(request.url);
  if (url.pathname !== '/') {
    return context.next();
  }

  const archetype = findArchetypeByCode(url.searchParams.get('t'));
  if (!archetype) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  // ホワイトリスト照合済みコードからのみ固定値を組み立てる
  const imageUrl = `${url.origin}/ogp/${archetype.code}.png`;
  const title = `【${archetype.name}（${archetype.code}）】Z世代検定 2026`;
  const quotedTagline = archetype.tagline.startsWith('「')
    ? archetype.tagline
    : `「${archetype.tagline}」`;
  const description = `${quotedTagline}｜10問クイズであなたのZ世代純度＆全24タイプを約1分で診断！`;

  const setContent = (value: string): RewriterHandler => ({
    element(el) {
      el.setAttribute('content', value);
    },
  });

  return new HTMLRewriter()
    .on('meta[property="og:image"]', setContent(imageUrl))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[name="twitter:image"]', setContent(imageUrl))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))
    .transform(response);
};
