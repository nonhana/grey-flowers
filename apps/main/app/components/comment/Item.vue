<script setup lang="ts">
import { ChevronRight, MapPin, Reply, X } from '@lucide/vue';

type Comment = CommentItem | ParentCommentItem;

const props = withDefaults(
  defineProps<{
    comment: Comment;
    activeCommentId?: number;
    recordMode?: boolean;
    isChild?: boolean;
  }>(),
  {
    activeCommentId: undefined,
  },
);

const emits = defineEmits<{
  (e: 'reply', value: IReplyComment): void;
  (e: 'delete', value: IDeleteComment): void;
  (e: 'activate', value: number | undefined): void;
}>();

const { callHanaDialog } = useDialog();
const { userStore } = useStore();

const { userInfo, loggedIn } = toRefs(userStore);

const isMe = computed(() => userInfo.value?.userId === props.comment.author.id);

const isActive = computed(() => props.activeCommentId === props.comment.id);

const isParentCommentItem = (comment: Comment): comment is ParentCommentItem =>
  'children' in comment;

const handleReply = () => {
  const replyToData = {
    userId: props.comment.author.id,
    username: props.comment.author.username,
    commentId: props.comment.id,
    content: props.comment.content,
  };
  if (props.comment.level === 'PARENT') {
    emits('reply', { ...replyToData, parentId: props.comment.id, targetCommentLevel: 'PARENT' });
  } else if (props.comment.parent) {
    emits('reply', {
      ...replyToData,
      parentId: props.comment.parent.id,
      targetCommentLevel: 'CHILD',
    });
  }
};

const handleDelete = () => {
  const deleteData = {
    id: props.comment.id,
  };
  if (props.comment.level === 'PARENT') {
    emits('delete', { ...deleteData, level: 'PARENT' });
  } else if (props.comment.parent) {
    emits('delete', { ...deleteData, level: 'CHILD', parentId: props.comment.parent.id });
  }
};

const confirmDelete = () => {
  void callHanaDialog({
    title: '提示',
    content: '确定要删除这条评论吗？',
    showCancelButton: true,
    onOk: handleDelete,
  });
};

const handleActivate = (id: number | undefined) => {
  emits('activate', id);
};

const isReplyToParentComment = computed(
  () => props.recordMode && props.comment.parent && !props.comment.replyToComment,
);

const isReplyToChildComment = computed(() => props.recordMode && props.comment.replyToComment);

const blockquoteContent = computed(() =>
  isReplyToParentComment.value
    ? (props.comment.parent?.content ?? '')
    : (props.comment.replyToComment?.content ?? ''),
);
</script>

<template>
  <div
    class="relative flex w-full border-spacing-x-3.5 gap-4 border-b border-primary py-4 last:border-none dark:border-hana-black-200"
  >
    <div class="hidden shrink-0 md:block">
      <HanaAvatar
        :size="10"
        :avatar="comment.author.avatar"
        :site="comment.author.site"
        :username="comment.author.username"
      />
    </div>
    <div
      class="flex min-w-0 flex-1 flex-col gap-4 transition-all"
      :class="{ 'bg-hana-blue-150 dark:bg-hana-black-800': isActive }"
    >
      <div class="flex h-5 items-center gap-2">
        <HanaUsername
          :avatar="comment.author.avatar"
          :site="comment.author.site"
          :username="comment.author.username"
        />
        <ChevronRight v-if="comment.replyToUser" class="dark:text-hana-white" :size="20" />
        <HanaUsername
          v-if="comment.replyToUser"
          :avatar="comment.author.avatar"
          :site="comment.author.site"
          :username="comment.replyToUser.username"
          class="font-normal"
        />
        <HanaButton
          v-if="comment.replyToComment && !recordMode"
          :icon="MapPin"
          aria-label="定位到回复目标"
          icon-button
          @mouseenter="handleActivate(comment.replyToComment.id)"
          @mouseleave="handleActivate(undefined)"
          @focus="handleActivate(comment.replyToComment.id)"
          @blur="handleActivate(undefined)"
        />
      </div>
      <ProseBlockquote
        v-if="!isChild && recordMode && (isReplyToParentComment || isReplyToChildComment)"
      >
        {{ blockquoteContent }}
      </ProseBlockquote>
      <MarkdownRenderer :value="comment.contentMarkdown" class="custom-markdown">
        <template #empty>
          <p class="break-words whitespace-pre-wrap">
            {{ comment.content }}
          </p>
        </template>
      </MarkdownRenderer>
      <div
        class="flex h-6 items-center gap-2"
        :class="{ 'scrollbar-none overflow-x-auto': recordMode }"
      >
        <span class="text-sm text-nowrap dark:text-hana-white">{{ comment.publishedAt }}</span>
        <NuxtLink
          v-if="recordMode"
          :to="comment.path"
          class="font-code text-sm text-nowrap text-text transition-colors hover:text-hana-blue dark:text-hana-white-700 dark:hover:text-hana-blue-200"
        >
          {{ comment.path }}
        </NuxtLink>
        <ClientOnly>
          <HanaTooltip v-if="loggedIn && !recordMode" content="点击回复" animation="slide">
            <HanaButton :icon="Reply" aria-label="回复评论" icon-button @click="handleReply" />
          </HanaTooltip>
          <HanaTooltip v-if="isMe && !recordMode" content="删除评论" animation="slide">
            <HanaButton :icon="X" aria-label="删除评论" icon-button @click="confirmDelete" />
          </HanaTooltip>
        </ClientOnly>
      </div>
      <div
        v-if="isParentCommentItem(comment) && comment.children?.length"
        class="rounded-lg bg-primary-100 px-4 dark:bg-hana-black-600"
      >
        <CommentItem
          v-for="child in comment.children"
          :key="child.id"
          :comment="child"
          :active-comment-id
          :record-mode
          is-child
          @reply="emits('reply', $event)"
          @delete="emits('delete', $event)"
          @activate="emits('activate', $event)"
        />
      </div>
    </div>
  </div>
</template>
