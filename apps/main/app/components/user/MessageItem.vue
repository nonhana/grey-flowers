<script setup lang="ts">
const props = defineProps<{
  message: CommentItem;
}>();

const messageTip = computed(() => (props.message.parent ? '回复了你的评论' : '评论了你的文章'));

const blockquoteContent = computed(() =>
  props.message.parent
    ? props.message.replyToComment
      ? props.message.replyToComment.content
      : props.message.parent.content
    : '',
);
</script>

<template>
  <div
    class="relative flex w-full border-spacing-x-3.5 gap-4 border-b border-primary py-4 last:border-none dark:border-hana-black-200"
  >
    <div class="hidden shrink-0 md:block">
      <HanaAvatar
        :size="10"
        :avatar="message.author.avatar"
        :site="message.author.site"
        :username="message.author.username"
      />
    </div>
    <div class="flex min-w-0 flex-1 flex-col gap-4">
      <div class="flex h-5 items-center gap-2">
        <HanaUsername
          :avatar="message.author.avatar"
          :site="message.author.site"
          :username="message.author.username"
        />
        <span class="dark:text-hana-white">{{ messageTip }}</span>
      </div>
      <ProseBlockquote v-if="props.message.parent">
        {{ blockquoteContent }}
      </ProseBlockquote>
      <MarkdownRenderer
        :value="message.contentMarkdown"
        class="custom-markdown break-words text-black dark:text-hana-white"
      >
        <template #empty>
          <p class="m-0 leading-normal break-words whitespace-pre-wrap">
            {{ message.content }}
          </p>
        </template>
      </MarkdownRenderer>
      <div class="scrollbar-none flex h-6 items-center gap-2 overflow-x-auto">
        <span class="text-sm text-nowrap dark:text-hana-white">{{ message.publishedAt }}</span>
        <NuxtLink
          :to="message.path"
          class="font-code text-sm text-nowrap text-text transition-colors hover:text-hana-blue dark:text-hana-white-700 dark:hover:text-hana-blue-200"
        >
          {{ message.path }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
