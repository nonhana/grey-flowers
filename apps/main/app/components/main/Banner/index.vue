<script setup lang="ts">
import { ArrowDown } from '@lucide/vue';

const colorMode = useColorMode();
const isDark = ref(false);

onMounted(() => (isDark.value = colorMode.value === 'dark'));
watch(colorMode, () => (isDark.value = colorMode.value === 'dark'));

const scrollToHead = () => {
  const contentWrapper = document.getElementById('global-scroll-view-wrapper');
  if (contentWrapper) {
    contentWrapper.scrollTo({
      top: 732,
      behavior: 'smooth',
    });
  }
};
</script>

<template>
  <div class="relative h-[732px] w-full">
    <transition name="page">
      <NuxtImg
        v-if="isDark"
        class="absolute inset-0 size-full object-cover"
        src="/images/banner.webp"
        alt="banner"
      />
      <NuxtImg
        v-else
        class="absolute inset-0 size-full object-cover"
        src="/images/evening.webp"
        alt="evening"
      />
    </transition>
    <div class="absolute left-0 top-0 grid size-full">
      <div class="flex items-center justify-center">
        <MainBannerLogo />
      </div>
    </div>
    <button
      type="button"
      aria-label="向下滚动"
      class="absolute bottom-0 left-0 h-40 w-full flex cursor-pointer items-center justify-center border-0 opacity-0 duration-300 from-[#00000000] to-[#00000066] bg-gradient-to-b hover:opacity-100 focus-visible:opacity-100"
      @click="scrollToHead"
    >
      <ArrowDown class="text-gray-200 animate-bounce" :size="64" />
    </button>
  </div>
</template>
