const TRAILING_SLASHES_RE = /\/+$/;

export const concatUrl = (originUrl: string, ...paths: Array<string>) =>
  `${originUrl.replace(TRAILING_SLASHES_RE, '')}/${paths.join('/')}`;
