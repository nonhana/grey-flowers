<script setup lang="ts">
const props = defineProps<{
  category: {
    id: number;
    name: string;
    cover: string | null;
    articleCount: number;
  };
  index: number;
}>();

const { data } = await useFetch('/api/articles/list', {
  query: { category: props.category.name, page: 1, pageSize: 6 },
});

const articleData = computed(() => (data.value ? data.value.payload : []));

const isFlipped = ref(false);

const opacity = ref(0);
const top = ref('10px');

onMounted(() => {
  floatAnimation(opacity, top);
});

const categoryPath = computed(() => `/articles/categories/${flatStr(props.category.name)}`);
</script>

<template>
  <article
    class="relative h-56 perspective-[1000px]"
    :style="{ transition: `all 0.2s ${index * 0.1}s`, opacity, transform: `translateY(${top})` }"
  >
    <div
      role="presentation"
      class="relative size-full transition-transform duration-700 transform-style-3d"
      :class="{ 'rotate-y-180': isFlipped }"
      @mouseenter="isFlipped = true"
      @mouseleave="isFlipped = false"
      @focusin="isFlipped = true"
      @focusout="isFlipped = false"
    >
      <div
        class="absolute inset-0 flex items-center justify-center rounded-lg text-xl font-bold text-white backface-hidden"
      >
        <NuxtImg
          :src="category.cover || ''"
          :alt="category.name"
          class="absolute -z-10 size-full rounded-lg object-cover"
        />
        <span class="relative select-none">{{ category.name }}</span>
      </div>
      <div
        class="absolute inset-0 rotate-y-180 rounded-lg bg-white p-4 shadow-md backface-hidden dark:bg-hana-black"
      >
        <div class="relative size-full">
          <header class="flex w-fit items-center gap-1 text-text dark:text-hana-white-700">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24">
              <path
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"
              />
            </svg>
            <NuxtLink
              class="with-underline leading-5 hover:text-hana-blue dark:hover:text-hana-blue-200"
              :to="categoryPath"
              :aria-label="`前往 ${category.name} 目录`"
              :title="category.name"
            >
              {{ category.name }}
            </NuxtLink>
          </header>
          <main class="mt-5 grid grid-cols-2">
            <NuxtLink
              v-for="article in articleData"
              :key="article.id"
              :to="article.to"
              :aria-label="article.title"
              :title="article.title"
              class="hana-button dark:text-hana-white"
            >
              <span class="line-clamp-1">
                {{ article.title || '暂无标题' }}
              </span>
            </NuxtLink>
          </main>
          <footer
            class="absolute bottom-0 left-0 flex w-full justify-between text-text dark:text-hana-white-700"
          >
            <div class="flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24">
                <g
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                >
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                  <path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8m8 4H8m8 4H8" />
                </g>
              </svg>
              <span>{{ category.articleCount }} 篇文章</span>
            </div>
            <HanaButton
              :to="categoryPath"
              :aria-label="`前往 ${category.name} 目录`"
              shape="square"
            >
              more
            </HanaButton>
          </footer>
        </div>
      </div>
    </div>
  </article>
</template>
