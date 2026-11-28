<script setup lang="ts">
import type { CommentCreateInput } from '@grey-flowers/contracts';
import { commentCreateInputSchema } from '@grey-flowers/contracts';

const props = defineProps<{
  isRecently: boolean;
  replyTo: IReplyComment | null;
}>();

const emits = defineEmits<{
  (e: 'published', value: CommentItem): void;
}>();

const route = useRoute();
const { fullPath, path } = route;

const { userStore } = useStore();
const { callHanaMessage } = useMessage();
const apiClient = useApiClient();

const { userInfo } = toRefs(userStore);

const visible = defineModel<boolean>();

const { replyTo } = toRefs(props);
const dialogTitle = computed(() => (replyTo.value ? `回复 ${replyTo.value.username} ：` : '评论'));
const inputPlaceholder = computed(() =>
  replyTo.value ? '想和 ta 讨论什么呢？' : '你有什么想说的呢？',
);

const content = ref('');

const publishing = ref(false);
const buttonText = computed(() => (publishing.value ? '发布中...' : '发表评论'));

const supportedSyntax = [
  '**粗体**',
  '*斜体*',
  '~~删除线~~',
  '`代码`',
  '[链接](url)',
  '> 引用',
  '- 列表',
  '```代码块```',
];
const publishComment = async (objData: CommentCreateInput) => {
  try {
    const data = await apiClient.legacyBearerRequest<CommentItem>('/api/comments/post', {
      method: 'POST',
      body: objData,
    });
    if (data.success && data.payload) {
      emits('published', data.payload);
      content.value = '';
      visible.value = false;
      callHanaMessage({
        type: 'success',
        message: '发布成功',
      });
    } else {
      callHanaMessage({
        type: 'error',
        message: data.statusMessage || '发布失败',
      });
    }
  } catch {
    callHanaMessage({
      type: 'error',
      message: '网络连接失败，请稍后重试。',
    });
  }
};

const handlePublish = async () => {
  const draft: CommentCreateInput = {
    path: props.isRecently ? fullPath : path,
    content: content.value,
  };
  if (replyTo.value) {
    draft.parentId = replyTo.value.parentId;
    if (replyTo.value.targetCommentLevel === 'CHILD') {
      draft.replyToUserId = replyTo.value.userId;
      draft.replyToCommentId = replyTo.value.commentId;
    }
  }

  const parsed = commentCreateInputSchema.safeParse(draft);
  if (!parsed.success) {
    callHanaMessage({
      message: parsed.error.issues[0]?.message ?? '评论提交失败。',
      type: 'error',
    });
    return;
  }

  publishing.value = true;
  await publishComment(parsed.data);
  publishing.value = false;
};
</script>

<template>
  <HanaDialog v-model="visible" :title="dialogTitle" width="700px">
    <ProseBlockquote v-if="replyTo" class="mb-5">
      <span class="line-clamp-2">{{ replyTo.content }}</span>
    </ProseBlockquote>
    <div class="mb-5 flex items-center gap-2">
      <HanaAvatar
        :size="10"
        :avatar="userInfo!.avatar"
        :username="userInfo!.username"
        :site="userInfo!.site"
        :show-info="false"
      />
      <div class="flex flex-col gap-1">
        <span class="font-bold text-black dark:text-hana-white">{{ userInfo!.username }}</span>
        <span class="text-sm text-text dark:text-hana-white-700">@{{ userInfo!.email }}</span>
      </div>
    </div>
    <div class="mb-5 flex flex-col gap-2">
      <HanaInput
        v-model="content"
        type="textarea"
        :placeholder="inputPlaceholder"
        resize="none"
        :rows="8"
      />
      <div class="flex flex-col gap-1.5 px-1 text-xs text-text dark:text-hana-white-700">
        <div class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span class="shrink-0">MD 支持：</span>
          <code
            v-for="syntax in supportedSyntax"
            :key="syntax"
            class="rounded bg-primary-100 px-1.5 py-0.5 font-code dark:bg-hana-black-600"
            >{{ syntax }}</code
          >
        </div>
        <div>不支持标题、表格、图片、HTML · 最多 2048 字</div>
      </div>
    </div>
    <div class="flex flex-col gap-4">
      <HanaButton class="w-full" dark-mode :disabled="publishing" @click="handlePublish">
        {{ buttonText }}
      </HanaButton>
    </div>
  </HanaDialog>
</template>
