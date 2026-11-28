<script setup lang="ts">
import { Route } from '@lucide/vue';

defineProps<{
  activeStatus: Array<boolean>;
}>();

const drawerRef = useTemplateRef<{ closeDrawer: () => void }>('drawerRef');

const route = useRoute();
const { routesMap } = useRoutesMap();

const visible = defineModel<boolean>();

watch(
  () => route.path,
  () => {
    drawerRef.value?.closeDrawer();
  },
);
</script>

<template>
  <HanaDrawer
    ref="drawerRef"
    v-model="visible"
    direction="left"
    title="路由导航"
    :icon="Route"
    width="240px"
  >
    <div class="mx-auto flex flex-col overflow-auto text-text">
      <div class="my-5 flex flex-col gap-2">
        <HanaButton
          v-for="([key, value], index) in routesMap"
          :key
          :icon="value.icon"
          :to="value.to"
          :aria-label="value.title"
          :active="activeStatus[index]"
          shape="square"
        >
          {{ value.title }}
        </HanaButton>
      </div>
    </div>
  </HanaDrawer>
</template>
