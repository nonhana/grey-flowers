<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    avatar: string;
    username: string;
    site: string | null;
    size: number;
    showInfo?: boolean;
  }>(),
  {
    // 既有公开 prop API 默认开启点击查看资料，保持兼容
    showInfo: true,
  },
);

const [visible, toggleVisible] = useToggle(false);

const handleClick = () => {
  if (props.showInfo) {
    toggleVisible();
  }
};
</script>

<template>
  <button
    type="button"
    :aria-label="`查看 ${username} 的资料`"
    class="shrink-0 cursor-pointer overflow-hidden rounded-full border-0 bg-transparent p-0"
    @click="handleClick"
  >
    <NuxtImg
      :src="avatar"
      :alt="`${username} avatar`"
      :width="size * 4"
      :height="size * 4"
      :style="{ width: `${size / 4}rem`, height: `${size / 4}rem` }"
      class="object-cover"
    />
  </button>
  <UserInfoViewer v-model="visible" v-bind="{ avatar, username, site }" />
</template>
