<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue';
import { Eye, EyeOff } from '@lucide/vue';

const props = withDefaults(
  defineProps<{
    name?: string;
    type?: 'text' | 'textarea' | 'password' | 'number';
    placeholder?: string;
    resize?: 'none' | 'vertical' | 'horizontal' | 'both';
    rows?: number;
    shape?: 'rounded' | 'sharp';
    prefixIcon?: LucideIcon;
    suffixIcon?: LucideIcon;
  }>(),
  {
    name: undefined,
    type: 'text',
    placeholder: '',
    resize: 'vertical',
    rows: 5,
    shape: 'sharp',
    prefixIcon: undefined,
    suffixIcon: undefined,
  },
);

const emits = defineEmits<{
  (e: 'keydown', event: KeyboardEvent): void;
  (e: 'input', event: Event): void;
}>();

defineSlots<{
  prefix?: () => unknown;
  suffix?: () => unknown;
}>();

const value = defineModel<string>();

const handleKeyDown = (event: KeyboardEvent) => {
  emits('keydown', event);
};

const handleInput = (event: Event) => {
  emits('input', event);
};

const showPassword = ref(false);

const toggleShowPassword = () => {
  showPassword.value = !showPassword.value;
};

const curType = computed(() => {
  if (props.type !== 'text' && props.type !== 'password') {
    return props.type;
  }
  return showPassword.value ? 'text' : props.type;
});
</script>

<template>
  <div class="relative w-full p-1">
    <template v-if="type === 'textarea'">
      <textarea
        v-model="value"
        :name
        :aria-label="placeholder || name || '输入框'"
        class="w-full border-hana-blue-50 bg-hana-blue-50 px-3 py-2 text-sm transition-all dark:border-hana-black-600 focus:border-hana-blue-400 dark:bg-hana-black-600 dark:text-hana-white placeholder:text-text focus:outline-0 dark:focus:border-hana-blue-200 dark:placeholder:text-hana-white-700"
        :class="shape === 'rounded' ? 'rounded-full' : 'rounded-lg'"
        :style="{ resize }"
        :placeholder
        :rows
        @keydown="handleKeyDown"
      />
    </template>

    <template v-else>
      <div class="relative w-full">
        <span
          v-if="prefixIcon || $slots.prefix"
          class="absolute left-3 top-1/2 text-text -translate-y-1/2 dark:text-hana-white-700"
        >
          <slot name="prefix" />
          <component :is="prefixIcon" v-if="prefixIcon" :size="20" />
        </span>
        <input
          v-model="value"
          :name
          :type="curType"
          :aria-label="placeholder || name || '输入框'"
          class="w-full border-hana-blue-50 bg-hana-blue-50 py-2 text-sm transition-all dark:border-hana-black-600 focus:border-hana-blue-400 dark:bg-hana-black-600 dark:text-hana-white placeholder:text-text focus:outline-0 dark:focus:border-hana-blue-200 dark:placeholder:text-hana-white-700"
          :class="[
            shape === 'rounded' ? 'rounded-full' : 'rounded-lg',
            prefixIcon || $slots.prefix ? 'pl-10' : 'pl-3',
            suffixIcon || $slots.suffix || type === 'password' ? 'pr-10' : 'pr-3',
          ]"
          :placeholder
          @keydown="handleKeyDown"
          @input="handleInput"
        />
        <div
          v-if="suffixIcon || $slots.suffix || type === 'password'"
          class="absolute right-3 top-1/2 flex text-text -translate-y-1/2 dark:text-hana-white-700"
        >
          <slot name="suffix" />
          <component :is="suffixIcon" v-if="suffixIcon && type !== 'password'" :size="20" />
          <component
            :is="showPassword ? Eye : EyeOff"
            v-else-if="type === 'password'"
            :size="20"
            class="cursor-pointer"
            @click="toggleShowPassword"
          />
        </div>
      </div>
    </template>
  </div>
</template>
