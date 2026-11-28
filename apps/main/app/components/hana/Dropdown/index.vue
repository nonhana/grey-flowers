<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    showArrow?: boolean;
    position?: 'top' | 'bottom' | 'left' | 'right';
    offset?: 'start' | 'center' | 'end';
    trigger?: 'hover' | 'click' | 'auto';
    animation?: 'fade' | 'slide';
    clickClose?: boolean;
  }>(),
  {
    position: 'bottom',
    offset: 'center',
    trigger: 'auto',
    animation: 'slide',
    // 既有公开 prop API 默认展示箭头且点击后关闭，保持兼容
    showArrow: true,
    clickClose: true,
  },
);

const emits = defineEmits<{
  command: [command: DropdownCommand];
}>();

defineSlots<{
  default?: (props: { visible: boolean }) => unknown;
  dropdown?: (props: { click: () => void; close: () => void; visible: boolean }) => unknown;
}>();

// 事件委托触发点击事件
const handleClick = (e: Event, fn: () => void) => {
  const target = e.target as HTMLElement;
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'a' || tagName === 'li') {
    if (target.dataset.command) emits('command', target.dataset.command);
    if (props.clickClose) fn();
  }
};
</script>

<template>
  <div>
    <HanaTooltip type="dropdown" :position :offset :trigger :animation :show-arrow>
      <template #default="{ visible }">
        <slot v-if="$slots.default" :visible />
      </template>
      <template #content="{ close, visible }">
        <div
          role="menu"
          tabindex="0"
          @click="($event) => handleClick($event, close)"
          @keydown.enter="($event) => handleClick($event, close)"
        >
          <slot name="dropdown" :click="close" :close :visible />
        </div>
      </template>
    </HanaTooltip>
  </div>
</template>
