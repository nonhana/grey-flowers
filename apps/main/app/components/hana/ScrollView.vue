<script setup lang="ts">
const props = defineProps<{
  containerId?: string;
  contentWrapperId?: string;
  contentWrapperClass?: string;
  contentId?: string;
  contentClass?: string;
  scrollbarClass?: string;
  scrollEvents?: Array<(e: Event) => void>;
}>();

const emit = defineEmits<{
  (e: 'scroll', offset: number): void;
  (e: 'heightChange', height: number): void;
}>();

defineSlots<{
  default?: () => unknown;
}>();

const containerElement = useTemplateRef<HTMLElement>('containerRef');
const contentWrapperElement = useTemplateRef<HTMLElement>('contentWrapperRef');
const contentElement = useTemplateRef<HTMLElement>('contentRef');

const scrollBarPos = ref<'right' | 'bottom' | 'none'>('right');
const containerHeight = ref(0);
const containerWidth = ref(0);
const contentHeight = ref(0);
const contentWidth = ref(0);
const scrollOffset = ref(0);

const isRight = computed(() => scrollBarPos.value === 'right');
const isBottom = computed(() => scrollBarPos.value === 'bottom');
const isNone = computed(() => scrollBarPos.value === 'none');

const thumbLength = computed(() => {
  if (
    (isRight.value && (containerHeight.value === 0 || contentHeight.value === 0)) ||
    (isBottom.value && (containerWidth.value === 0 || contentWidth.value === 0))
  ) {
    return 0;
  }
  const ratio = isRight.value
    ? containerHeight.value / contentHeight.value
    : containerWidth.value / contentWidth.value;
  const trackSize = isRight.value ? containerHeight.value : containerWidth.value;
  return Math.max(ratio * trackSize, 20);
});

const thumbOffset = computed(() => {
  if (
    (isRight.value && contentHeight.value <= containerHeight.value) ||
    (isBottom.value && contentWidth.value <= containerWidth.value)
  ) {
    return 0;
  }
  const maxScrollLength = isRight.value
    ? contentHeight.value - containerHeight.value
    : contentWidth.value - containerWidth.value;
  const maxThumbLength =
    (isRight.value ? containerHeight.value : containerWidth.value) - thumbLength.value;
  return (scrollOffset.value / maxScrollLength) * maxThumbLength;
});

const scrollBarStyle = computed(() => {
  if (isRight.value) {
    return {
      width: '100%',
      height: `${thumbLength.value}px`,
      transform: `translateY(${thumbOffset.value}px)`,
    };
  }
  if (isBottom.value) {
    return {
      height: '100%',
      width: `${thumbLength.value}px`,
      transform: `translateX(${thumbOffset.value}px)`,
    };
  }
  return {};
});

let startOffset = 0;
let startScrollOffset = 0;

const onMouseMove = (e: MouseEvent) => {
  if (!contentWrapperElement.value) return;
  const deltaOffset = (isRight.value ? e.clientY : e.clientX) - startOffset;
  const scrollableLength = isRight.value
    ? contentHeight.value - containerHeight.value
    : contentWidth.value - containerWidth.value;
  const trackLength =
    (isRight.value ? containerHeight.value : containerWidth.value) - thumbLength.value;

  if (trackLength <= 0) return;

  const newScrollOffset = startScrollOffset + deltaOffset * (scrollableLength / trackLength);
  if (isRight.value) {
    contentWrapperElement.value.scrollTop = newScrollOffset;
  } else {
    contentWrapperElement.value.scrollLeft = newScrollOffset;
  }
};

const onMouseUp = () => {
  document.removeEventListener('mousemove', onMouseMove);
  document.removeEventListener('mouseup', onMouseUp);
};

const onThumbMouseDown = (e: MouseEvent) => {
  startOffset = isRight.value ? e.clientY : e.clientX;
  startScrollOffset = scrollOffset.value;
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);
};

const onScroll = (e: Event) => {
  const target = e.target as HTMLDivElement;
  scrollOffset.value = isRight.value ? target.scrollTop : target.scrollLeft;
  emit('scroll', scrollOffset.value);
};

const updateSizes = () => {
  // 为了兼容客户端动态加载，内容高度变化时不重置滚动状态
  void nextTick(() => {
    if (!containerElement.value || !contentElement.value) return;
    containerHeight.value = containerElement.value.clientHeight;
    containerWidth.value = containerElement.value.clientWidth;
    contentHeight.value = contentElement.value.scrollHeight;
    contentWidth.value = contentElement.value.scrollWidth;

    if (contentHeight.value > containerHeight.value) {
      scrollBarPos.value = 'right';
    } else if (contentWidth.value > containerWidth.value) {
      scrollBarPos.value = 'bottom';
    } else {
      scrollBarPos.value = 'none';
    }
  });
};

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  const container = containerElement.value;
  const wrapper = contentWrapperElement.value;
  const content = contentElement.value;
  if (!container || !wrapper || !content) return;

  props.scrollEvents?.forEach((fn) => wrapper.addEventListener('scroll', fn));

  resizeObserver = new ResizeObserver(updateSizes);
  resizeObserver.observe(content);
  resizeObserver.observe(container);

  updateSizes();

  const { height } = container.getBoundingClientRect();
  emit('heightChange', height);
});

onUnmounted(() => {
  const wrapper = contentWrapperElement.value;
  if (wrapper) {
    props.scrollEvents?.forEach((fn) => wrapper.removeEventListener('scroll', fn));
  }
  resizeObserver?.disconnect();
  document.removeEventListener('mousemove', onMouseMove);
  document.removeEventListener('mouseup', onMouseUp);
});

defineExpose({
  containerHeight,
  containerWidth,
  contentHeight,
  contentWidth,
});
</script>

<template>
  <div
    :id="containerId"
    ref="containerRef"
    role="group"
    class="relative size-full overflow-hidden"
    :class="[{ 'md:pr-2': isRight, 'md:pb-2': isBottom }]"
  >
    <div
      :id="contentWrapperId"
      ref="contentWrapperRef"
      class="scrollbar-none h-full w-full overflow-auto"
      :class="contentWrapperClass"
      @scroll="onScroll"
    >
      <div :id="contentId" ref="contentRef" :class="contentClass">
        <slot />
      </div>
    </div>

    <div
      class="absolute rounded bg-hana-blue-100 dark:bg-hana-black-800"
      :class="[
        scrollbarClass,
        isNone ? 'hidden' : 'hidden md:block',
        {
          'top-0 right-0 h-full w-2': isRight,
          'bottom-0 left-0 h-2 w-full': isBottom,
        },
      ]"
    >
      <div
        v-if="!isNone"
        role="button"
        tabindex="0"
        class="rounded bg-hana-blue-200 dark:bg-hana-white-700"
        :style="scrollBarStyle"
        @mousedown.prevent="onThumbMouseDown"
      />
    </div>
  </div>
</template>
