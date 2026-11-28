<script lang="ts" setup>
const { uiInfoStore } = useStore();
const { scrollTop, scrollHeight, clientHeight } = toRefs(uiInfoStore);

const curScrollPercent = computed(() => {
  const totalScrollableHeight = scrollHeight.value - clientHeight.value;
  if (totalScrollableHeight <= 0) {
    return 0;
  }

  const percent = Math.ceil((scrollTop.value / totalScrollableHeight) * 100);
  return Math.min(percent, 100);
});

const showPercent = ref(true);
const toggleShowPercent = () => {
  showPercent.value = !showPercent.value;
};

const scrollToTop = () => {
  const contentWrapper = document.getElementById('global-scroll-view-wrapper');
  if (contentWrapper) {
    contentWrapper.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }
};
</script>

<template>
  <div class="hana-card relative">
    <HanaTooltip content="返回顶部" position="left" animation="slide">
      <button
        type="button"
        aria-label="返回顶部"
        class="hana-button size-10 items-center justify-center font-bold"
        @click="scrollToTop"
        @mouseenter="toggleShowPercent"
        @mouseleave="toggleShowPercent"
        @focus="toggleShowPercent"
        @blur="toggleShowPercent"
      >
        <span class="absolute" :class="{ 'opacity-0': !showPercent }">{{ curScrollPercent }}%</span>
        <svg
          class="absolute"
          :class="{ 'opacity-0': showPercent }"
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
        >
          <path
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="m5 12l7-7l7 7m-7 7V5"
          />
        </svg>
      </button>
    </HanaTooltip>
  </div>
</template>
