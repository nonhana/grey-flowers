<script setup lang="ts">
import type { CommentCount, CommentDeleteResult } from '@grey-flowers/contracts';
import { Send } from '@lucide/vue';

const props = withDefaults(
  defineProps<{
    type?: 'default' | 'recently';
    path?: string;
  }>(),
  {
    type: 'default',
    path: undefined,
  },
);

const isRecently = computed(() => props.type === 'recently');

const { userStore } = useStore();
const { loggedIn } = toRefs(userStore);
const { callHanaMessage } = useMessage();
const apiClient = useApiClient();

const route = useRoute();
const { fullPath, path: routePath, hash } = route;

const queryPath = computed(() => props.path ?? (isRecently.value ? fullPath : routePath));

const page = ref(1);
const pageSize = ref(10);

const totalCount = ref(0);
const parentCount = ref(0);
const commentList = ref<Array<ParentCommentItem>>([]);

const fetchTotal = async () => {
  try {
    const data = await apiClient.mainRequest<CommentCount>('/api/comments/count', {
      query: { path: queryPath.value },
    });
    if (data.success) {
      totalCount.value = data.payload?.totalCount ?? 0;
      parentCount.value = data.payload?.parentCount ?? 0;
    }
  } catch {
    // 网络/上游异常时计数保持 0 即可，不向上抛；空态本就是可接受降级。
  }
};

const fetchComments = async () => {
  try {
    const data = await apiClient.mainRequest<Array<ParentCommentItem>>('/api/comments/list', {
      query: { path: queryPath.value, page: page.value, pageSize: pageSize.value },
    });
    if (data.success) {
      commentList.value = data.payload ?? [];
    }
  } catch {
    // 同上：不更新列表（保持上一页/空态），不向上抛。
  }
};

onMounted(() => {
  void fetchTotal();
  void fetchComments();
});

// 翻页重取：分页器改页不会自然触发重新请求。
watch(page, () => {
  void fetchComments();
});

// 同一路由内切换文章 / recent 参数变化时，回到第一页并整体刷新。
// 不在第一页时改 page 会由上面的 watch 接手重取，这里就不再自己发一次。
watch(queryPath, () => {
  void fetchTotal();
  if (page.value === 1) void fetchComments();
  else page.value = 1;
});

const submitDialogVisible = ref(false);
const replyTo = ref<IReplyComment | null>(null);

watch(submitDialogVisible, (newV) => {
  if (!newV) {
    replyTo.value = null;
  }
});

const toggleVisible = () => {
  submitDialogVisible.value = !submitDialogVisible.value;
};

const checkBeforeToggleVisible = () => {
  if (loggedIn.value) toggleVisible();
  else userStore.toggleLoginWindow();
};

const handleReply = (value: IReplyComment) => {
  replyTo.value = value;
  toggleVisible();
};

const removeComment = (target: IDeleteComment) => {
  if (target.level === 'PARENT') {
    const index = commentList.value.findIndex((item) => item.id === target.id);
    const childrenLength = commentList.value[index]?.children.length ?? 0;
    if (index !== -1) {
      commentList.value.splice(index, 1);
    }
    totalCount.value -= 1 + childrenLength;
  } else {
    const parent = commentList.value.find((item) => item.id === target.parentId);
    if (parent) {
      const index = parent.children.findIndex((item) => item.id === target.id);
      if (index !== -1) {
        parent.children.splice(index, 1);
      }
      totalCount.value -= 1;
    }
  }
};

const handleDelete = async (value: IDeleteComment) => {
  try {
    const data = await apiClient.legacyBearerRequest<CommentDeleteResult>('/api/comments/delete', {
      method: 'POST',
      body: { commentId: value.id },
    });
    if (data.success) {
      removeComment(value);
      callHanaMessage({
        type: 'success',
        message: '删除成功',
      });
      return;
    }

    callHanaMessage({
      type: 'error',
      message: data.statusMessage || '删除失败',
    });
  } catch {
    callHanaMessage({
      type: 'error',
      message: '网络连接失败，请稍后重试。',
    });
  }
};

const handlePublished = (comment: CommentItem) => {
  if (comment.level === 'PARENT') {
    commentList.value.unshift({ ...comment, children: [] });
  } else {
    const parent = commentList.value.find((item) => item.id === comment.parent?.id);
    if (parent) {
      parent.children.push(comment);
    }
  }
  totalCount.value += 1;
};

const activeCommentId = ref<number>();
const handleActivate = (id: number | undefined) => {
  activeCommentId.value = id;
};

watch(
  () => hash,
  (newV) => {
    if (newV === '#comments') {
      setTimeout(() => {
        const comments = document.getElementById('comments');
        if (comments) {
          comments.scrollIntoView({ behavior: 'smooth' });
        }
      }, 1000);
    }
  },
  { immediate: true },
);
</script>

<template>
  <div id="comments" class="flex flex-col gap-5">
    <div
      class="w-full hana-card p-4!"
      :class="{ 'border-2 border-hana-blue dark:border-hana-blue-200 shadow-none': isRecently }"
    >
      <header class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <span class="text-2xl text-hana-blue font-bold dark:text-hana-blue-200">评论</span>
          <span class="text-xl text-hana-blue-200">{{ totalCount }}</span>
        </div>
        <HanaButton
          :icon="Send"
          dark-mode
          shape="square"
          icon-button
          aria-label="发表评论"
          class="group size-10 transition-all hover:w-32"
          @click="checkBeforeToggleVisible"
        >
          <span class="text-nowrap hidden group-hover:block">发表评论</span>
        </HanaButton>
      </header>
      <main>
        <CommentItem
          v-for="comment in commentList"
          :key="comment.id"
          :active-comment-id
          :comment
          @reply="handleReply"
          @delete="handleDelete"
          @activate="handleActivate"
        />
      </main>
    </div>
    <div v-if="type !== 'recently'" class="m-auto">
      <HanaPaginator v-model="page" :total="parentCount" :page-size />
    </div>
  </div>
  <CommentSubmit
    v-model="submitDialogVisible"
    :is-recently
    :reply-to
    @published="handlePublished"
  />
</template>
