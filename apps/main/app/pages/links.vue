<script setup lang="ts">
import type { Friend, Work } from '@grey-flowers/contracts';
import { BookHeart, Link as LinkIcon, Sticker } from '@lucide/vue';

import { linksPageData } from '#shared/data/meta';

useHead({
  title: linksPageData.title,
  meta: [
    {
      name: 'description',
      content: linksPageData.description,
    },
  ],
});

const { data: articleResponse } = await useFetch('/api/markdown/friends', {
  key: 'friends-article',
});

const { data: friendsResponse } = await useFetch('/api/friends/list', {
  key: 'friends-list',
});

const { data: worksResponse } = await useFetch('/api/works/list', {
  key: 'works-list',
});

const article = computed<MarkdownPagePayload | null>(
  () => (articleResponse.value?.payload as MarkdownPagePayload | null) ?? null,
);

const friendCards = computed(() => {
  const items = (friendsResponse.value?.payload as Array<Friend> | undefined) ?? [];
  const cards = [];
  for (const friend of items) {
    cards.push({ ...friend, color: friend.color ?? '' });
  }
  return cards;
});
const workCards = computed(() => {
  const items = (worksResponse.value?.payload as Array<Work> | undefined) ?? [];
  const cards = [];
  for (const work of items) {
    cards.push({ ...work, color: work.color ?? '' });
  }
  return cards;
});
</script>

<template>
  <div class="flex flex-col gap-8">
    <HanaInfoCard title="友情链接" :icon="BookHeart">
      <div class="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        <LinksCard
          v-for="(friend, index) in friendCards"
          :key="friend.id"
          v-bind="{ ...friend, index }"
        />
      </div>
    </HanaInfoCard>
    <HanaInfoCard title="自己写的一些作品" :icon="LinkIcon">
      <div class="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        <LinksCard v-for="(work, index) in workCards" :key="work.id" v-bind="{ ...work, index }" />
      </div>
    </HanaInfoCard>
    <HanaInfoCard title="来做朋友吧" :icon="Sticker">
      <MarkdownRenderer
        v-if="article"
        :value="article"
        class="flex flex-col gap-4 leading-7 dark:text-hana-white"
      />
    </HanaInfoCard>
    <Comment />
  </div>
</template>
