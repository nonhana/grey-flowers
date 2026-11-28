import type { DummyRuleMap } from 'oxlint';

export const toErrorRules = (rules: Record<string, unknown> | undefined): DummyRuleMap => {
  if (!rules) return {};
  const result: DummyRuleMap = {};
  for (const [name, entry] of Object.entries(rules)) {
    if (entry === 'off' || entry === 0) {
      result[name] = 'off';
    } else if (entry === 'warn' || entry === 1) {
      result[name] = 'error';
    } else if (entry === 'error' || entry === 2) {
      result[name] = 'error';
    } else if (Array.isArray(entry)) {
      const items: ReadonlyArray<unknown> = entry;
      const [level, ...rest] = items;
      if (level === 'off' || level === 0) {
        result[name] = 'off';
      } else {
        result[name] = ['error', ...rest];
      }
    }
  }
  return result;
};
