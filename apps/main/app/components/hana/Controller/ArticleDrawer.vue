<script lang="ts" setup>
import { Menu } from '@lucide/vue';

const { articleStore } = useStore();
const { content, neighbors } = toRefs(articleStore);

const drawerVisible = ref(false);

const toggleDrawer = () => {
  drawerVisible.value = !drawerVisible.value;
};
</script>

<template>
  <div class="hana-card relative">
    <HanaTooltip content="打开文章目录" position="left" animation="slide">
      <button
        type="button"
        aria-label="打开文章目录"
        class="hana-button size-10 items-center justify-center"
        @click="toggleDrawer"
      >
        <Menu class="absolute" :size="20" />
      </button>
    </HanaTooltip>
  </div>
  <div class="block xl:hidden">
    <ArticleDrawer
      v-if="content?.toc"
      v-model="drawerVisible"
      :toc="content.toc"
      :prev="neighbors[0]"
      :next="neighbors[1]"
    />
  </div>
</template>
