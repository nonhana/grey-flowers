<script setup lang="ts">
import type { ActivityPublic } from '@grey-flowers/contracts';
import type { LucideIcon } from '@lucide/vue';
import { Feather, Image, Images, MessageCircle, Music4 } from '@lucide/vue';

const props = defineProps<{
  item: ActivityPublic;
}>();

const emit = defineEmits<{
  (e: 'select', item: ActivityPublic): void;
}>();

const previewImage = computed(() => props.item.images[0] ?? '');
const trackPreview = computed(() => props.item.music[0]);
const imageCount = computed(() => props.item.images.length);
const musicCount = computed(() => props.item.music.length);

const typeLabel = computed(() => {
  if (imageCount.value > 0) return '图片';
  if (musicCount.value > 0) return '音乐';
  return '随记';
});

const typeIcon = computed<LucideIcon>(() => {
  if (imageCount.value > 0) return Image;
  if (musicCount.value > 0) return Music4;
  return MessageCircle;
});

const getFallbackContent = (item: ActivityPublic) => {
  if (item.music.length > 0) {
    const track = item.music[0];
    return track ? `记下了正在循环的 ${track.title}。` : '记下了一段想留住的音乐。';
  }

  if (item.images.length > 0) return `贴上了 ${item.images.length} 张想留下的图片。`;

  return '留下了一则很短的近况。';
};

const fallbackExcerpt = computed(() => {
  const rawContent = props.item.content.trim();
  return rawContent.length > 0 ? rawContent : getFallbackContent(props.item);
});

const previewRef = useTemplateRef<HTMLElement>('previewRef');
const previewContentRef = useTemplateRef<HTMLElement>('previewContentRef');
const { clamped: previewClamped } = useOverflowClamp(previewRef, previewContentRef);

const absoluteDate = computed(() => formatDateDotYmdHm(props.item.publishedAt));
const compactDate = computed(() => formatMonthDay(props.item.publishedAt));

const detailAriaLabel = computed(
  () => `查看${typeLabel.value}动态详情，发布时间 ${absoluteDate.value}`,
);
</script>

<template>
  <div
    role="button"
    tabindex="0"
    class="group w-[min(82vw,22rem)] shrink-0 cursor-pointer rounded-3xl border border-primary/55 bg-gradient-to-b from-white via-hana-blue-50/70 to-white p-5 text-left shadow-sm transition-colors transition-shadow transition-transform duration-300 ease-out hover:-translate-y-0.5 hover:border-hana-blue/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-hana-blue/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none sm:w-80 lg:w-88 xl:w-96 dark:border-hana-black-200/80 dark:from-hana-black-800 dark:via-hana-black-700 dark:to-hana-black dark:hover:border-hana-blue-300/40 dark:focus-visible:ring-hana-blue-300/45 dark:focus-visible:ring-offset-hana-black-800"
    :aria-label="detailAriaLabel"
    :data-activity-card-id="item.id"
    @click="emit('select', props.item)"
    @keydown.enter.prevent="emit('select', props.item)"
    @keydown.space.prevent="emit('select', props.item)"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="flex size-9 shrink-0 items-center justify-center rounded-full bg-hana-blue-100/80 text-hana-blue dark:bg-hana-black-600 dark:text-hana-blue-200"
        >
          <component :is="typeIcon" :size="16" />
        </span>

        <div class="min-w-0">
          <p class="text-xs/5 text-hana-blue dark:text-hana-blue-200">
            {{ typeLabel }}
          </p>
          <time
            :datetime="item.publishedAt"
            :title="absoluteDate"
            class="mt-1 block text-xs/5 text-text dark:text-hana-white-700"
          >
            {{ formatRelativeTime(item.publishedAt) }}
          </time>
        </div>
      </div>

      <span class="text-xs/5 text-text dark:text-hana-white-700">
        {{ compactDate }}
      </span>
    </div>

    <div
      ref="previewRef"
      class="pointer-events-none mt-4 max-h-24 overflow-hidden text-sm/6 text-hana-black dark:text-hana-white"
      :class="previewClamped ? 'hana-content-fade' : ''"
    >
      <div ref="previewContentRef">
        <MarkdownRenderer :value="item.contentMarkdown" class="custom-markdown">
          <template #empty>
            <p class="break-words whitespace-pre-line">
              {{ fallbackExcerpt }}
            </p>
          </template>
        </MarkdownRenderer>
      </div>
    </div>

    <div
      v-if="previewImage"
      class="relative mt-4 overflow-hidden rounded-[1.25rem] border border-white/70 bg-white/75 dark:border-hana-black-200/80 dark:bg-hana-black-700/70"
    >
      <HanaLazyImg
        :src="previewImage"
        alt="最近动态配图预览"
        img-class="aspect-[5/3] object-cover object-top duration-500 ease-out select-none group-hover:scale-103"
      />

      <span
        v-if="imageCount > 1"
        class="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-xs text-white"
      >
        <Images :size="12" />
        {{ imageCount }}
      </span>

      <span
        v-if="musicCount > 0"
        class="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/82 px-2 py-1 text-xs text-hana-blue backdrop-blur-sm dark:bg-hana-black/78 dark:text-hana-blue-200"
      >
        <Music4 :size="12" />
        {{ musicCount }} 首歌
      </span>
    </div>

    <div
      v-else-if="trackPreview"
      class="mt-4 flex items-center gap-3 rounded-[1.25rem] border border-primary/50 bg-white/72 p-3 dark:border-hana-black-200/80 dark:bg-hana-black-700/70"
    >
      <div v-if="trackPreview.cover" class="size-16 shrink-0 overflow-hidden rounded-2xl">
        <HanaLazyImg
          :src="trackPreview.cover"
          :alt="trackPreview.album || trackPreview.title"
          width="100%"
          height="100%"
          surface-class=""
          img-class="block size-full rounded-2xl object-cover select-none"
        />
      </div>

      <div
        v-else
        class="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-hana-blue-100 text-hana-blue dark:bg-hana-black-600 dark:text-hana-blue-200"
      >
        <Music4 :size="20" />
      </div>

      <div class="min-w-0 flex-1">
        <p class="mt-1 line-clamp-2 text-sm/6 text-hana-black dark:text-hana-white">
          {{ trackPreview.title }}
        </p>
        <p class="mt-1 truncate text-xs/5 text-text dark:text-hana-white-700">
          {{ trackPreview.artist }}
        </p>
      </div>

      <span
        v-if="musicCount > 1"
        class="rounded-full bg-hana-blue-100/80 px-2 py-1 text-xs text-hana-blue dark:bg-hana-black-600 dark:text-hana-blue-200"
      >
        {{ musicCount }}
      </span>
    </div>

    <div
      v-else
      class="mt-4 flex items-center gap-2 rounded-[1.25rem] border border-dashed border-primary/45 bg-white/55 px-3 py-3 text-xs text-text dark:border-hana-black-200/80 dark:bg-hana-black-700/55 dark:text-hana-white-700"
    >
      <Feather :size="14" />
      Something to remember
    </div>

    <div
      class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-text dark:text-hana-white-700"
    >
      <span class="inline-flex items-center gap-1">
        <MessageCircle :size="12" />
        {{ item.commentCount }} 评论
      </span>
      <span v-if="imageCount > 0" class="inline-flex items-center gap-1">
        <Image :size="12" />
        {{ imageCount }} 张图
      </span>
      <span v-if="musicCount > 0" class="inline-flex items-center gap-1">
        <Music4 :size="12" />
        {{ musicCount }} 首歌
      </span>
    </div>
  </div>
</template>
