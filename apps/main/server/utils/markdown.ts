import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';

import type { MDCParserResult } from '@nuxtjs/mdc';

const MARKDOWN_TOC_OPTIONS = {
  depth: 2,
  searchDepth: 2,
} as const;

const STATIC_MARKDOWN_SOURCES: Record<StaticMarkdownPageSlug, string> = {
  about: 'markdown/about.md',
  friends: 'markdown/friends.md',
};

/**
 * 静态页（非文章）的展示标题。这些页面占用同名 URL/标题，不应以同名文章
 * 出现在 feed / 邻章等公开列表里 —— 需要隐藏时引用本常量，不要散落字面量。
 */
export const STATIC_MARKDOWN_TITLES: ReadonlyArray<string> = ['About', 'Friends'];

const staticMarkdownCache = new Map<StaticMarkdownPageSlug, Promise<MarkdownPagePayload>>();

export const isStaticMarkdownPageSlug = (
  value: string | undefined,
): value is StaticMarkdownPageSlug => value === 'about' || value === 'friends';

export const parseAppMarkdown = async (content: string) =>
  await parseMarkdown(content, {
    toc: MARKDOWN_TOC_OPTIONS,
  });

export const toMarkdownRenderPayload = (parsed: MDCParserResult): MarkdownRenderPayload => ({
  body: parsed.body,
  data: parsed.data,
  toc: parsed.toc,
  excerpt: parsed.excerpt,
});

const readStaticMarkdownSource = async (relativePath: string) => {
  const searchRoots = [join(process.cwd(), '.output/public'), join(process.cwd(), 'public')];

  for (const root of searchRoots) {
    try {
      // 按优先级依次尝试静态目录，命中即返回
      // oxlint-disable-next-line no-await-in-loop
      return await readFile(join(root, relativePath), 'utf8');
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
      if (code !== 'ENOENT') {
        throw error;
      }
    }
  }

  throw createError({
    statusCode: 404,
    statusMessage: `Static markdown asset "${relativePath}" was not found`,
  });
};

const loadStaticMarkdownPage = async (
  slug: StaticMarkdownPageSlug,
): Promise<MarkdownPagePayload> => {
  const markdownSource = await readStaticMarkdownSource(STATIC_MARKDOWN_SOURCES[slug]);
  const parsed = await parseAppMarkdown(markdownSource);

  return {
    id: slug,
    path: `/${slug}`,
    stem: slug,
    ...toMarkdownRenderPayload(parsed),
  };
};

export const getStaticMarkdownPage = async (
  slug: StaticMarkdownPageSlug,
): Promise<MarkdownPagePayload> => {
  const cached = staticMarkdownCache.get(slug);
  if (cached) {
    return await cached;
  }

  const task = loadStaticMarkdownPage(slug);
  staticMarkdownCache.set(slug, task);

  try {
    return await task;
  } catch (error) {
    staticMarkdownCache.delete(slug);
    throw error;
  }
};
