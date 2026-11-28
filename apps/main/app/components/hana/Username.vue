<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    avatar: string;
    username: string;
    site: string | null;
    showInfo?: boolean;
    class?: string;
  }>(),
  {
    showInfo: true,
    class: undefined,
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
    class="cursor-pointer border-0 bg-transparent p-0 text-hana-blue-400 font-bold dark:text-hana-white-700"
    :class="props.class"
    @click="handleClick"
  >
    {{ username }}
  </button>
  <UserInfoViewer v-model="visible" v-bind="{ avatar, username, site }" />
</template>
