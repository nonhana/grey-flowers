<script setup lang="ts">
withDefaults(
  defineProps<{
    href?: string;
    target?: '_blank' | '_parent' | '_self' | '_top' | null;
  }>(),
  {
    href: '',
    target: '_blank',
  },
);

defineSlots<{
  default?: () => unknown;
}>();
</script>

<template>
  <NuxtLink
    :href
    :aria-label="`外部链接：${href}`"
    :target
    class="with-underline text-hana-blue after:mx-1 after:font-mono after:opacity-50 after:content-['↗'] dark:text-hana-blue-200"
    style="word-break: break-word"
  >
    <slot />
  </NuxtLink>
</template>
