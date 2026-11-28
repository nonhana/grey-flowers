<script setup lang="ts">
import type { ActivityPublic } from '@grey-flowers/contracts';
import { AtSign, Clock, ExternalLink, MessageCircle } from '@lucide/vue';

const props = defineProps<{
  item: ActivityPublic;
  index: number;
}>();

const router = useRouter();

const opacity = ref(0);
const top = ref('10px');
const previewRef = useTemplateRef<HTMLElement>('previewRef');
const previewContentRef = useTemplateRef<HTMLElement>('previewContentRef');
const { clamped: previewClamped } = useOverflowClamp(previewRef, previewContentRef);

const transitionDelay = computed(() => `${(props.index % 20) * 0.1}s`);
const transitionStyle = computed(() => `all 0.2s ${transitionDelay.value}`);

onMounted(() => {
  floatAnimation(opacity, top);
});

const gotoDetail = () => {
  void router.push(`/recently?id=${props.item.id}`);
};
</script>

<template>
  <div
    class="hana-card p-5!"
    :data-recently-activity-id="item.id"
    :style="{ transition: transitionStyle, opacity, transform: `translateY(${top})` }"
  >
    <header class="flex justify-between">
      <div class="flex items-center gap-2">
        <HanaAvatar
          :size="10"
          :avatar="hanaInfo.avatar"
          :username="hanaInfo.username"
          :site="hanaInfo.site"
          :show-info="false"
        />
        <div class="flex flex-col gap-1">
          <span class="font-bold text-black dark:text-hana-white">{{ hanaInfo.username }}</span>
          <span class="flex items-center space-x-1 text-sm text-text dark:text-hana-white-700">
            <Clock :size="14" />
            <time :datetime="item.publishedAt">{{ item.publishedAt }}</time>
          </span>
        </div>
      </div>
      <HanaTooltip content="查看原文" animation="slide">
        <HanaButton icon-button :icon="ExternalLink" aria-label="查看原文" @click="gotoDetail" />
      </HanaTooltip>
    </header>
    <main class="my-5 space-y-5 text-black dark:text-hana-white">
      <div
        ref="previewRef"
        class="max-h-36 overflow-hidden"
        :class="previewClamped ? 'hana-content-fade' : ''"
      >
        <div ref="previewContentRef">
          <MarkdownRenderer :value="item.contentMarkdown" class="custom-markdown">
            <template #empty>
              <p class="leading-6 break-words whitespace-pre-wrap">
                {{ item.content }}
              </p>
            </template>
          </MarkdownRenderer>
        </div>
      </div>
      <RecentlyPhotoGrid :images="item.images" @click="gotoDetail" />
      <RecentlyMusicCard v-if="item.music && item.music.length > 0" :music="item.music" />
    </main>
    <footer
      class="flex items-center justify-between border-t border-primary pt-5 text-text dark:text-hana-white-700"
    >
      <span class="flex items-center space-x-1">
        <AtSign :size="14" />
        <span>{{ item.id }}</span>
      </span>
      <HanaTooltip content="点击评论" animation="slide">
        <HanaButton :icon="MessageCircle" @click="gotoDetail">
          {{ item.commentCount }}
        </HanaButton>
      </HanaTooltip>
    </footer>
  </div>
</template>
