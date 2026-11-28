<script setup lang="ts">
import Message from './Item.vue';

interface MessageItem extends MessageOptions {
  key: number;
}

const messages = ref<Array<MessageItem>>([]);
let keyCounter = 0;

const removeMessage = (key: number) => {
  messages.value = messages.value.filter((msg) => msg.key !== key);
};

const addMessage = (options: MessageOptions) => {
  const key = keyCounter++;
  messages.value.push({ ...options, key });

  setTimeout(() => {
    removeMessage(key);
  }, options.timeout ?? 3000);
};

defineExpose({
  addMessage,
});
</script>

<template>
  <div class="fixed top-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-4">
    <transition-group name="message-container">
      <div v-for="msg in messages" :key="msg.key" class="relative">
        <Message v-bind="msg" />
      </div>
    </transition-group>
  </div>
</template>

<style scoped>
.message-container-move,
.message-container-enter-active,
.message-container-leave-active {
  transition: all 0.3s ease;
}

.message-container-enter-from,
.message-container-leave-to {
  transform: translateY(calc(-100% - 1rem));
}

.message-container-leave-active {
  position: absolute;
  &:last-child {
    position: relative;
  }
}
</style>
