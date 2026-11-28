const WHITESPACE_REGEX = /\s+/g;

export const flatStr = (str: string): string =>
  str.trim().replace(WHITESPACE_REGEX, '-').toLowerCase();

export const antiFlatStr = (str: string): string => {
  const words = str.split('-');
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};
