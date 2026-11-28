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
  <h2 :id class="with-underline w-fit text-3xl">
    <NuxtLink :to="`#${id}`" :aria-label="`锚点链接：${id}`" class="hana-article-title">
      <slot />
    </NuxtLink>
  </h2>
</template>
