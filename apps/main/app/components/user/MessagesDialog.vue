<script setup lang="ts">
const visible = defineModel<boolean>();

const apiClient = useApiClient();

const messages = ref<Array<CommentItem>>([]);

const fetching = ref(false);

const fetchUserMessages = async () => {
  fetching.value = true;
  const data = await apiClient.legacyBearerRequest<Array<CommentItem>>('/api/user/messages', {});
  if (data.success) {
    messages.value = data.payload ?? [];
  }
  fetching.value = false;
};

onMounted(fetchUserMessages);
</script>

<template>
  <HanaDialog v-model="visible" title="最近 10 条消息" width="800px">
    <div class="px-4">
      <UserMessageItem v-for="message in messages" :key="message.id" :message />
      <div
        v-if="!fetching && !messages.length"
        class="w-full flex flex-col items-center justify-center gap-4 text-xl"
      >
        <NuxtImg src="/images/empty.webp" alt="空空如也" class="size-40 rounded-lg" />
        <span>空空如也...</span>
      </div>
    </div>
  </HanaDialog>
</template>
