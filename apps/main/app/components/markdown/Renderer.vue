<script setup lang="ts">
const props = defineProps<{
  value?: MarkdownRenderPayload | null;
}>();
const emits = defineEmits<{
  (e: 'ready'): void;
}>();

defineSlots<{
  default?: () => unknown;
  empty?: () => unknown;
}>();

defineOptions({
  inheritAttrs: false,
});

const attrs = useAttrs();
const rendererAttrs = computed<Record<string, unknown>>(() => attrs);
const renderCycle = ref(0);

watch(
  () => props.value?.body,
  () => {
    renderCycle.value += 1;
  },
);
</script>

<template>
  <MDCRenderer
    v-if="value?.body"
    :key="renderCycle"
    v-bind="rendererAttrs"
    :body="value.body"
    :data="value.data"
    @vue:mounted="emits('ready')"
  >
    <slot />
  </MDCRenderer>
  <slot v-else name="empty" />
</template>
