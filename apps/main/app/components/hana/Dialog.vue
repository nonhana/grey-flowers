<script setup lang="ts">
import { X } from '@lucide/vue';
import type { TransitionProps } from 'vue';

import type { DialogOptions } from '~/composables/useDialog';

const props = withDefaults(defineProps<DialogOptions>(), {
  title: '',
  content: undefined,
  okText: undefined,
  cancelText: undefined,
  onOk: undefined,
  onCancel: undefined,
  overlayOpacity: 0.5,
  width: '400px',
  height: 'auto',
  navigationMode: 'history',
  // 既有公开 prop API 默认开启高度过渡、遮罩关闭、隐藏滚动条与确认按钮，保持兼容
  programmatic: false,
  smoothHeight: true,
  closable: true,
  hideScrollbar: true,
  showOkButton: true,
});

const emits = defineEmits<{
  (e: 'ok'): void;
  (e: 'cancel'): void;
  (e: 'destroy'): void;
  (e: 'update:modelValue', value: boolean): void;
}>();

defineSlots<{
  header?: (props: { close: () => void }) => unknown;
  default?: () => unknown;
  footer?: () => unknown;
}>();

const programmaticVisible = ref(false);
const dialogVisible = computed(() =>
  props.programmatic ? programmaticVisible.value : !!props.modelValue,
);
const navigationMode = computed(() => props.navigationMode);

const isClient = ref(false);

const BASE_Z_INDEX = 40;
const reducedMotion = usePreferredReducedMotion();

const dialogRef = useTemplateRef<HTMLElement>('dialog');
const contentRef = useTemplateRef<HTMLElement>('content');
const { height: contentHeight } = useElementSize(contentRef, { width: 0, height: 0 });

const handleClose = () => {
  if (props.programmatic && !props.closable) {
    return;
  }

  if (props.programmatic) {
    programmaticVisible.value = false;
  } else {
    emits('update:modelValue', false);
  }
};

const { overlayId, overlayIndex, isTopOverlay } = useOverlayNavigation({
  visible: dialogVisible,
  navigationMode,
  close: handleClose,
});
const { trapFocus } = useFocusTrap(dialogRef, dialogVisible);

const dialogTitleId = `${overlayId}-title`;
const dialogZIndex = computed(() => BASE_Z_INDEX + overlayIndex.value);

const shouldSmoothHeight = computed(
  () =>
    !props.programmatic &&
    props.height === 'auto' &&
    props.smoothHeight &&
    reducedMotion.value !== 'reduce',
);

const viewportHeight = ref('auto');
let heightFrameId: number | null = null;

const cancelHeightFrame = () => {
  if (heightFrameId !== null) {
    cancelAnimationFrame(heightFrameId);
    heightFrameId = null;
  }
};

const setViewportHeight = (nextHeight: string) => {
  if (viewportHeight.value === nextHeight) return;

  cancelHeightFrame();
  heightFrameId = requestAnimationFrame(() => {
    viewportHeight.value = nextHeight;
    heightFrameId = null;
  });
};

const syncViewportHeight = () => {
  if (!dialogVisible.value) {
    viewportHeight.value = 'auto';
    return;
  }

  if (!shouldSmoothHeight.value) {
    viewportHeight.value = props.height;
    return;
  }

  const measuredHeight = contentRef.value?.scrollHeight ?? contentHeight.value;
  const nextHeight = `${Math.ceil(measuredHeight)}px`;
  setViewportHeight(nextHeight);
};

onMounted(() => {
  isClient.value = true;
  if (props.programmatic) {
    requestAnimationFrame(() => {
      programmaticVisible.value = true;
    });
  } else {
    syncViewportHeight();
  }
});

const transitionClasses: TransitionProps = {
  enterActiveClass: 'transition-all duration-300',
  enterFromClass: 'opacity-0 scale-105',
  enterToClass: 'opacity-100',
  leaveActiveClass: 'transition-all duration-300',
  leaveFromClass: 'opacity-100',
  leaveToClass: 'opacity-0 scale-95',
};

const handleAfterLeave = () => {
  emits('destroy');
};

const backdropOpacity = ref(0);
const computedOverlayOpacity = computed(() => {
  if (!dialogVisible.value) return 0;
  return props.programmatic ? 0.5 : props.overlayOpacity;
});

watch(dialogVisible, (newV) => {
  if (newV) {
    // 使用 nextTick 确保 DOM 更新后再触发动画
    void nextTick(() => {
      backdropOpacity.value = computedOverlayOpacity.value;
      syncViewportHeight();
    });
  } else {
    backdropOpacity.value = 0;
    cancelHeightFrame();
    viewportHeight.value = props.height;
  }
});

const handleKeydown = (event: KeyboardEvent) => {
  if (!dialogVisible.value || !isTopOverlay.value) return;

  trapFocus(event);

  if (event.key === 'Escape') {
    handleClose();
  }
};

watch(
  dialogVisible,
  (isVisible) => {
    if (typeof window === 'undefined') return;

    if (isVisible) {
      window.addEventListener('keydown', handleKeydown);
    } else {
      window.removeEventListener('keydown', handleKeydown);
    }
  },
  { immediate: true },
);

watch(
  [contentHeight, shouldSmoothHeight, () => props.height],
  () => {
    syncViewportHeight();
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown);
  }
  cancelHeightFrame();
});

defineExpose({
  handleClose,
});
</script>

<template>
  <div class="contents">
    <teleport v-if="isClient" to="body">
      <div
        role="presentation"
        class="fixed inset-0 bg-black transition-opacity duration-300"
        :class="{ 'pointer-events-none': !dialogVisible }"
        :style="{
          zIndex: dialogZIndex,
          opacity: backdropOpacity,
        }"
        @click="handleClose"
      />
      <transition v-bind="transitionClasses" @after-leave="handleAfterLeave">
        <div
          v-if="dialogVisible"
          :id="overlayId"
          ref="dialog"
          role="dialog"
          :aria-labelledby="title ? dialogTitleId : undefined"
          aria-modal="true"
          tabindex="-1"
          class="fixed top-1/2 left-1/2 max-w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow dark:bg-hana-black"
          :style="{ width, zIndex: dialogZIndex }"
        >
          <div class="mb-5">
            <slot name="header" :close="handleClose">
              <div v-if="!hideHeader" class="flex items-center">
                <span
                  v-if="title"
                  :id="dialogTitleId"
                  class="flex-1 text-2xl font-bold dark:text-hana-white"
                  >{{ title }}</span
                >
                <HanaButton
                  v-if="!programmatic"
                  :icon="X"
                  aria-label="关闭对话框"
                  class="relative -top-2 -right-2 ml-auto"
                  icon-button
                  @click="handleClose"
                />
              </div>
            </slot>
          </div>
          <div v-if="props.programmatic">
            <span class="dark:text-hana-white">{{ props.content }}</span>
          </div>
          <div
            v-else
            class="max-h-[80dvh] overflow-y-auto"
            :class="[
              {
                'transition-[height] duration-200 ease-out': shouldSmoothHeight,
                'scrollbar-none': props.hideScrollbar,
              },
            ]"
            :style="{ height: shouldSmoothHeight ? viewportHeight : props.height }"
          >
            <div ref="content">
              <slot />
            </div>
          </div>
          <div v-if="props.programmatic" class="mt-5 flex justify-end gap-4">
            <HanaButton
              v-if="props.showCancelButton"
              shape="square"
              class="w-20"
              @click="emits('cancel')"
            >
              {{ props.cancelText || '取消' }}
            </HanaButton>
            <HanaButton
              v-if="props.showOkButton"
              dark-mode
              shape="square"
              class="w-20"
              @click="emits('ok')"
            >
              {{ props.okText || '确定' }}
            </HanaButton>
          </div>
          <div v-else-if="$slots.footer" class="mt-5">
            <slot name="footer" />
          </div>
        </div>
      </transition>
    </teleport>
  </div>
</template>
