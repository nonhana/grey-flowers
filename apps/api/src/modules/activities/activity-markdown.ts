import type {
  RestrictedMarkdownFailure,
  RestrictedMarkdownPayload,
} from '@/lib/restricted-markdown';
import { createRestrictedMarkdown } from '@/lib/restricted-markdown';

export type ActivityMarkdownPayload = RestrictedMarkdownPayload;

export type ActivityMarkdownParseRes =
  | { success: true; payload: ActivityMarkdownPayload | null }
  | ({ success: false } & RestrictedMarkdownFailure);

const activityMarkdown = createRestrictedMarkdown({
  clobberPrefix: 'activity-',
  resourceLabel: '动态',
  keepExcerpt: true,
  validatorKey: 'activity-markdown-validator',
});

export const shouldSkipActivityMarkdown = (content: string) => content.trim().length === 0;

export const parseActivityMarkdown = async (content: string): Promise<ActivityMarkdownParseRes> => {
  if (shouldSkipActivityMarkdown(content)) {
    return { success: true, payload: null };
  }

  return activityMarkdown.parse(content);
};
