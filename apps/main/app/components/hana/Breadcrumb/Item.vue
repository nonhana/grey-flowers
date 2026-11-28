<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue';

const props = defineProps<{
  to?: string;
}>();

defineSlots<{
  default?: () => unknown;
}>();

const route = useRoute();
const { path } = toRefs(route);

const component = computed(() => {
  if (props.to) return resolveComponent('NuxtLink');
  return 'div';
});

const breadcrumbContext = inject<
  | {
      separator?: string;
      separatorIcon?: LucideIcon;
    }
  | undefined
>('breadcrumbKey', undefined);
</script>

<template>
  <span id="breadcrumb-item" class="flex items-center">
    <component
      :is="component"
      v-bind="to ? { to } : {}"
      class="hana-button inline-block!"
      :class="{
        'hover:text-hana-blue dark:text-hana-blue-200': to,
        'hana-button--active': path === to?.split('?')[0],
      }"
    >
      <slot />
    </component>
    <component
      :is="breadcrumbContext?.separatorIcon"
      v-if="breadcrumbContext?.separatorIcon"
      id="separator"
    />
    <span v-else id="separator" class="mx-2 font-bold">{{ breadcrumbContext?.separator }}</span>
  </span>
</template>

<style scoped>
#breadcrumb-item {
  &:last-child {
    #separator {
      display: none;
    }
  }
}
</style>
