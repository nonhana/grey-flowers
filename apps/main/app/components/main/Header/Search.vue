<script setup lang="ts">
import { Search } from '@lucide/vue';

const route = useRoute();
const dialogVisible = ref(false);
const triggerRef = useTemplateRef<{ $el?: HTMLElement }>('trigger');

const focusTrigger = () => {
  triggerRef.value?.$el?.focus();
};

watch(dialogVisible, (isVisible, wasVisible) => {
  if (!isVisible && wasVisible) {
    void nextTick(() => focusTrigger());
  }
});

watch(
  () => route.fullPath,
  () => {
    dialogVisible.value = false;
  },
);
</script>

<template>
  <div>
    <HanaButton
      ref="trigger"
      icon-button
      :icon="Search"
      aria-label="搜索文章"
      @click="dialogVisible = true"
    />
    <SearchDialog v-model="dialogVisible" />
  </div>
</template>
