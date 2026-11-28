<script setup lang="ts">
withDefaults(
  defineProps<{
    id?: string;
  }>(),
  {
    id: '',
  },
);

defineSlots<{
  default?: () => unknown;
}>();
</script>

<template>
  <h3 :id class="with-underline w-fit text-2xl">
    <NuxtLink :to="`#${id}`" :aria-label="`锚点链接：${id}`" class="hana-article-title">
      <slot />
    </NuxtLink>
  </h3>
</template>
