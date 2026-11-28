<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue';

const props = withDefaults(
  defineProps<{
    icon?: LucideIcon;
    to?: string;
    command?: string;
    center?: boolean;
  }>(),
  {
    icon: undefined,
    to: undefined,
    command: undefined,
  },
);

defineSlots<{
  default?: () => unknown;
}>();

const component = computed(() => {
  if (props.to) return resolveComponent('NuxtLink');
  return 'li';
});
</script>

<template>
  <component
    :is="component"
    :to
    class="hana-button min-w-[100px] gap-2"
    :class="[center ? 'justify-center' : 'justify-start']"
    v-bind="command ? { 'data-command': command } : {}"
  >
    <component :is="icon" v-if="icon" :size="20" />
    <slot />
  </component>
</template>
