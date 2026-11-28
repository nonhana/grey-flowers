<script setup lang="ts">
import { ArrowLeft, ArrowRight } from '@lucide/vue';

const props = defineProps<{
  prev: NeighborItem;
  next: NeighborItem;
}>();
const { prev, next } = toRefs(props);
</script>

<template>
  <div class="hana-card h-fit w-60 shrink-0 justify-self-end">
    <HanaTooltip v-if="prev" position="left" :content="prev.title" animation="slide">
      <NuxtLink
        :to="prev.path"
        :aria-label="prev.title"
        class="hana-button w-full justify-center gap-10"
      >
        <span>上一篇</span>
        <ArrowLeft class="animate-bounce-x" />
      </NuxtLink>
    </HanaTooltip>
    <HanaTooltip v-if="next" position="left" :content="next.title" animation="slide">
      <NuxtLink
        :to="next.path"
        :aria-label="next.title"
        class="hana-button w-full justify-center gap-10"
      >
        <span>下一篇</span>
        <ArrowRight class="animate-bounce-x" />
      </NuxtLink>
    </HanaTooltip>
  </div>
</template>
