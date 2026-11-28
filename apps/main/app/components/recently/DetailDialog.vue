<script setup lang="ts">
import type { ActivityPublic } from '@grey-flowers/contracts';
import { Clock, LoaderCircle } from '@lucide/vue';
import { HanaImgViewer } from 'hana-img-viewer';

const props = withDefaults(
  defineProps<{
    status?: ActivityDetailStatus;
    item?: ActivityPublic;
    errorMessage?: string | null;
    navigationMode?: OverlayNavigationMode;
  }>(),
  {
    status: 'ready',
    item: undefined,
    errorMessage: null,
    navigationMode: 'history',
  },
);

const visible = defineModel<boolean>();

const activityPath = computed(() => (props.item ? `/recently?id=${props.item.id}` : ''));
const markdownPayload = computed<MarkdownRenderPayload | null>(
  () => (props.item?.contentMarkdown as MarkdownRenderPayload | null | undefined) ?? null,
);

const { isContentReady, shouldShowLoading, markMarkdownReady } = useDetailContentReady({
  status: computed(() => props.status),
  hasItem: computed(() => !!props.item),
  requiresMarkdown: computed(() => !!markdownPayload.value?.body),
  itemKey: computed(() => props.item?.id),
});
</script>

<template>
  <HanaDialog v-model="visible" :navigation-mode title="动态详情" width="800px">
    <div
      v-if="shouldShowLoading"
      class="flex flex-col items-center gap-3 py-8 text-text dark:text-hana-white-700"
    >
      <LoaderCircle :size="28" class="animate-spin" />
      <p>正在加载动态详情...</p>
    </div>

    <div v-else-if="status === 'notFound'">
      <p class="text-gray-500">未找到动态详情，请稍后再试。</p>
    </div>

    <div v-else-if="status === 'error'">
      <p class="text-error-3">
        {{ errorMessage || '动态详情加载失败，请稍后重试。' }}
      </p>
    </div>

    <div v-if="status === 'ready' && item" v-show="isContentReady">
      <header class="flex items-center gap-2">
        <HanaAvatar
          :size="10"
          :avatar="hanaInfo.avatar"
          :username="hanaInfo.username"
          :site="hanaInfo.site"
          :show-info="false"
        />
        <div class="flex flex-col gap-1">
          <span class="text-black font-bold dark:text-hana-white">{{ hanaInfo.username }}</span>
          <span class="flex items-center text-sm text-text dark:text-hana-white-700 space-x-1">
            <Clock :size="14" />
            <time :datetime="item.publishedAt">{{ item.publishedAt }}</time>
          </span>
        </div>
      </header>
      <main class="my-5 text-black dark:text-hana-white space-y-5">
        <MarkdownRenderer
          :value="item.contentMarkdown"
          class="custom-markdown"
          @ready="markMarkdownReady"
        >
          <template #empty>
            <p class="whitespace-pre-wrap break-words">
              {{ item.content }}
            </p>
          </template>
        </MarkdownRenderer>
        <div v-if="item.images && item.images.length" class="flex flex-col gap-5">
          <HanaImgViewer
            v-for="image in item.images"
            :key="image"
            :src="image"
            class="mx-auto max-h-[65dvh] max-w-full w-auto rounded-lg"
            style="width: auto"
          />
        </div>
        <RecentlyMusicCard v-if="item.music && item.music.length > 0" :music="item.music" />
      </main>
      <footer class="py-5">
        <Comment type="recently" :path="activityPath" />
      </footer>
    </div>
  </HanaDialog>
</template>
