<script setup lang="ts">
import type { ArticleSearchItem } from '@grey-flowers/contracts';

interface HighlightSegment {
  text: string;
  matched: boolean;
}

const props = withDefaults(
  defineProps<{
    item: ArticleSearchItem;
    query?: string;
    active?: boolean;
  }>(),
  {
    query: '',
  },
);

const WHITESPACE_RE = /\s+/;
const REGEX_META_RE = /[.*+?^${}()|[\]\\]/g;

const visibleTags = computed(() => props.item.tags.slice(0, 3));
const summary = computed(() => props.item.snippet || props.item.description || '暂无摘要');
const highlightTerms = computed(() => {
  const query = props.query.trim();
  if (!query) {
    return [];
  }

  return Array.from(new Set([query, ...query.split(WHITESPACE_RE)]), (term) => term.trim())
    .filter(Boolean)
    .toSorted((a, b) => b.length - a.length);
});

const highlightClass =
  'box-decoration-clone rounded-[6px] bg-hana-blue-150/85 px-1 text-hana-blue dark:bg-hana-blue/20 dark:text-hana-blue-200';

const escapeRegex = (value: string) => value.replace(REGEX_META_RE, '\\$&');

const splitHighlightSegments = (value: string): Array<HighlightSegment> => {
  if (!value || highlightTerms.value.length === 0) {
    return [{ text: value, matched: false }];
  }

  const pattern = new RegExp(`(${highlightTerms.value.map(escapeRegex).join('|')})`, 'giu');
  const matchedTerms = new Set(highlightTerms.value.map((term) => term.toLocaleLowerCase()));

  return value
    .split(pattern)
    .filter(Boolean)
    .map((text) => ({
      text,
      matched: matchedTerms.has(text.toLocaleLowerCase()),
    }));
};

const titleSegments = computed(() => splitHighlightSegments(props.item.title));
const summarySegments = computed(() => splitHighlightSegments(summary.value));
const categorySegments = computed(() => splitHighlightSegments(props.item.category));
const visibleTagItems = computed(() =>
  visibleTags.value.map((tag) => ({
    name: tag,
    segments: splitHighlightSegments(tag),
  })),
);
</script>

<template>
  <NuxtLink
    :to="item.to"
    data-search-result
    class="w-full rounded-2xl border px-4 py-3 text-left transition-all"
    :class="[
      active
        ? 'border-hana-blue/45 bg-hana-blue-50/70 shadow-sm dark:border-hana-blue-300/45 dark:bg-hana-black-700'
        : 'border-primary/45 bg-white/90 hover:border-hana-blue/30 hover:bg-primary/30 dark:border-hana-black-200/60 dark:bg-hana-black-800 dark:hover:border-hana-blue-300/35 dark:hover:bg-hana-black-700',
    ]"
  >
    <div class="flex items-start justify-between gap-3">
      <h3 class="line-clamp-1 text-base font-bold dark:text-hana-white">
        <template v-for="(segment, index) in titleSegments" :key="`${item.to}-title-${index}`">
          <span :class="segment.matched ? highlightClass : undefined">
            {{ segment.text }}
          </span>
        </template>
      </h3>
      <time
        class="shrink-0 font-code text-[11px] tracking-[0.04em] text-text dark:text-hana-white-700"
      >
        {{ item.publishedAt }}
      </time>
    </div>

    <p class="mt-2 line-clamp-2 text-sm/6 text-text-3 dark:text-hana-white-700">
      <template v-for="(segment, index) in summarySegments" :key="`${item.to}-summary-${index}`">
        <span :class="segment.matched ? highlightClass : undefined">
          {{ segment.text }}
        </span>
      </template>
    </p>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <span
        class="font-code text-[11px] tracking-[0.12em] text-text-3 uppercase dark:text-hana-white-700/85"
      >
        <template
          v-for="(segment, index) in categorySegments"
          :key="`${item.to}-category-${index}`"
        >
          <span :class="segment.matched ? highlightClass : undefined">
            {{ segment.text }}
          </span>
        </template>
      </span>
      <span
        v-for="tag in visibleTagItems"
        :key="tag.name"
        class="inline-flex items-center justify-center rounded-full border border-primary/55 bg-hana-white/80 px-2.5 py-1 font-code text-[11px] leading-none tracking-[0.03em] whitespace-nowrap text-text uppercase dark:border-hana-black-200/80 dark:bg-hana-black-700/72 dark:text-hana-white-700"
      >
        <template v-for="(segment, index) in tag.segments" :key="`${tag.name}-${index}`">
          <span :class="segment.matched ? highlightClass : undefined">
            {{ segment.text }}
          </span>
        </template>
      </span>
    </div>
  </NuxtLink>
</template>
