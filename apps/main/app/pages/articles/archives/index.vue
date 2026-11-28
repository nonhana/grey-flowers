<script setup lang="ts">
import { articleArchivesData } from '#shared/data/meta';

definePageMeta({
  name: 'archives',
});

const route = useRoute();
const router = useRouter();

const { data: fetchedCount } = await useFetch('/api/articles/count');
const count = computed(() => (fetchedCount.value ? (fetchedCount.value.payload ?? 0) : 0));

// 文章日期，key 为年份，value 为该年份下的月份数组
const { data: fetchedDataMap } = await useFetch('/api/articles/dates');
const dateMap = computed(() => (fetchedDataMap.value ? fetchedDataMap.value.payload : null));

const yearList = computed(() =>
  dateMap.value ? Object.keys(dateMap.value).toSorted((a, b) => Number(b) - Number(a)) : [],
);
const curYear = ref<string | null>(null);

const monthList = computed(() => {
  const months = curYear.value ? dateMap.value?.[curYear.value] : undefined;
  return months ? months.toSorted((a, b) => Number(b) - Number(a)) : [];
});
const curMonth = ref<string | null>(null);

const updateQuery = (params: { year?: string; month?: string }) => {
  const newQuery = {
    ...route.query,
    ...params,
  };
  if (JSON.stringify(route.query) !== JSON.stringify(newQuery)) {
    void router.replace({ query: newQuery });
  }
};

const syncQueryToState = () => {
  const yearFromQuery = typeof route.query.year === 'string' ? route.query.year : '';
  const monthFromQuery = typeof route.query.month === 'string' ? route.query.month : '';

  // 如果查询参数不存在，拿到最新的年份和月份
  const defaultYear = yearList.value[0] ?? null;
  const defaultMonth = monthList.value[0] ?? null;

  curYear.value = yearFromQuery || defaultYear;
  curMonth.value = monthFromQuery || defaultMonth;

  if (!yearFromQuery || !monthFromQuery) {
    updateQuery({
      year: curYear.value ?? undefined,
      month: curMonth.value ?? undefined,
    });
  }
};

watch(
  () => route.query,
  () => {
    syncQueryToState();
  },
  { immediate: true },
);

watch(curYear, (newYear) => {
  if (newYear) {
    updateQuery({ year: newYear, month: monthList.value[0] });
  }
});
watch(curMonth, (newMonth) => {
  if (newMonth) {
    updateQuery({ month: newMonth });
  }
});

syncQueryToState();

const toggleYear = (year: string) => {
  curYear.value = year;
};

const toggleMonth = (month: string) => {
  curMonth.value = month;
};

useHead({
  title: articleArchivesData.title,
  meta: [
    {
      name: 'description',
      content: articleArchivesData.description,
    },
  ],
});
</script>

<template>
  <div>
    <header class="mb-5 flex flex-col gap-5">
      <div class="text-xl text-hana-blue dark:text-hana-blue-200">
        <span>目前共计 <span class="font-bold">{{ count }}</span> 篇文章...继续加油</span>
      </div>
      <div class="hana-card flex gap-2 overflow-auto">
        <button
          v-for="year in yearList"
          :key="year"
          type="button"
          :class="{ 'hana-button--active': curYear === year }"
          class="hana-button inline-block"
          @click="toggleYear(year)"
        >
          <span>{{ year }}</span>
        </button>
      </div>
      <div v-if="monthList.length" class="hana-card flex gap-2 overflow-auto">
        <button
          v-for="month in monthList"
          :key="month"
          type="button"
          :class="{ 'hana-button--active': curMonth === month }"
          class="hana-button inline-block"
          @click="toggleMonth(month)"
        >
          <span>{{ month }} 月</span>
        </button>
      </div>
    </header>
    <main>
      <ArticleMain type="archives" />
    </main>
  </div>
</template>
