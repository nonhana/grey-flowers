import { seoData } from '#shared/data/meta';

interface OgImageRuntimeDefaults {
  extension?: string;
  [key: string]: unknown;
}

export interface ResolvedArticleImagePolicy {
  generatedImage: string;
  displayImage: string;
  displayImageSource: ArticleImageSource;
}

const TRAILING_SLASH_RE = /\/$/;

const joinBaseUrl = (baseURL: string, path: string) => {
  const normalizedBase =
    baseURL === '/' ? '' : `/${baseURL}`.replace(/\/+/g, '/').replace(TRAILING_SLASH_RE, '');

  return `${normalizedBase}${path}` || path;
};

export const getCanonicalGeneratedArticleImagePath = (article: ArticleOgImageInput) => {
  const runtimeConfig = useRuntimeConfig();
  const ogImageConfig = (runtimeConfig as Record<string, unknown>)['nuxt-og-image'] as {
    defaults: OgImageRuntimeDefaults;
  };
  const ogImageDefault = ogImageConfig.defaults;
  const extension =
    ogImageDefault.extension && ogImageDefault.extension.length > 0
      ? ogImageDefault.extension
      : 'png';
  // nuxt-og-image v7 直接对传入 options 做静态哈希且 dev 运行时拒绝 o_<hash>；
  // 先合入 ogImageDefault 与 defineOgImage 保持同哈希，dev 走动态编码、非 dev 走静态文件以适配 zeroRuntime。
  const { url } = buildOgImageUrl(
    {
      ...ogImageDefault,
      ...getArticleOgImageDefinition(article),
      _path: getArticlePagePath(article),
    },
    extension,
    !import.meta.dev,
    ogImageDefault,
  );

  return joinBaseUrl(runtimeConfig.app.baseURL, url);
};

export const resolveArticleImagePolicy = (
  article: ArticleOgImageInput,
): ResolvedArticleImagePolicy => {
  const generatedImage = getCanonicalGeneratedArticleImagePath(article);

  if (hasUsableArticleCover(article)) {
    return {
      generatedImage,
      displayImage: article.cover.trim(),
      displayImageSource: 'cover',
    };
  }

  return {
    generatedImage,
    displayImage: generatedImage,
    displayImageSource: 'generated',
  };
};

export const toAbsoluteArticleImageUrl = (image: string, siteUrl = seoData.mySite) =>
  new URL(image, `${siteUrl}/`).toString();
