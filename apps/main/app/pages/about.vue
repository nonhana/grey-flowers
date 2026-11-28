<script setup lang="ts">
import { ChevronDown } from '@lucide/vue';

import { aboutPageData } from '#shared/data/meta';

useHead({
  title: aboutPageData.title,
  meta: [
    {
      name: 'description',
      content: aboutPageData.description,
    },
  ],
});
</script>

<template>
  <div class="flex flex-col">
    <div class="relative h-[calc(100dvh-80px)] w-full">
      <AboutBanner class="relative top-8 lg:top-1/4 lg:translate-y-0" />
      <div class="absolute bottom-0 left-1/2 text-text -translate-x-1/2 dark:text-hana-white-700">
        <ChevronDown class="animate-bounce" :size="24" />
      </div>
    </div>
    <div class="relative h-[calc(100dvh-48px)]">
      <AboutSlogan class="relative top-1/2 -translate-y-1/2" />
      <div class="absolute bottom-0 left-1/2 text-text -translate-x-1/2 dark:text-hana-white-700">
        <ChevronDown class="animate-bounce" :size="24" />
      </div>
    </div>
    <div class="relative mb-20 mt-80">
      <AboutIntro />
    </div>
    <Comment />
  </div>
</template>
