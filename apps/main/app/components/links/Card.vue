<script setup lang="ts">
import type { LinkCardProps } from '#shared/types/link';

const props = defineProps<LinkCardProps & { index: number }>();

const opacity = ref(0);
const top = ref('10px');
const fallbackText = computed(() => props.site.charAt(0).toUpperCase() || '?');

onMounted(() => {
  floatAnimation(opacity, top);
});
</script>

<template>
  <div
    class="relative"
    :style="{
      transition: `all 0.2s ${props.index * 0.1}s`,
      opacity,
      transform: `translateY(${top})`,
    }"
  >
    <NuxtLink
      :to="props.url"
      :aria-label="`${props.owner}的个人网站`"
      target="_blank"
      :title="props.description"
      class="hana-card relative top-0 flex gap-5 p-5! transition-all hover:-translate-y-1 hover:bg-hana-blue-150! hover:shadow-lg! active:scale-95 active:bg-hana-blue-200! dark:bg-hana-black-700! dark:hover:bg-hana-black-800! dark:active:bg-hana-black-800!"
    >
      <HanaLazyImg
        :src="props.image"
        :alt="`${props.site}_logo`"
        :width="64"
        :height="64"
        :fallback-text
        class="shrink-0"
      />
      <div class="flex h-16 flex-col">
        <span class="line-clamp-1 text-black dark:text-hana-white">{{ props.site }}</span>
        <div class="flex flex-1 items-center">
          <span class="line-clamp-2 font-code text-xs">{{ props.description }}</span>
        </div>
      </div>
    </NuxtLink>
  </div>
</template>
