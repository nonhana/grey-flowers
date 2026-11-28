<script setup lang="ts">
import type { ArticleFilterQuery } from '@grey-flowers/contracts'

// URL 参数名保持 publishedAtMonth（契约字段为 month）。
type ArticleFilterUrlQuery = { [K in keyof ArticleFilterQuery as K extends 'month' ? 'publishedAtMonth' : K]: ArticleFilterQuery[K] }

const props = withDefaults(defineProps<{
  type?: 'common' | 'tags' | 'category' | 'archives'
}>(), {
  type: 'common',
})
const route = useRoute()

const { query } = toRefs(route)

function remainTwoDigits(num: string) {
  return num.length === 1
    ? `0${num}`
    : num
}

const whereObj = computed(() => {
  const filter: ArticleFilterUrlQuery = {}
  switch (props.type) {
    case 'tags':
      filter.tag = route.query.tag as string
      break
    case 'category':
      filter.category = antiFlatStr(route.params.category as string)
      break
    case 'archives':
      filter.publishedAtMonth = `${query.value.year}-${remainTwoDigits(String(query.value.month ?? '01'))}`
      break
  }
  return filter
})

const cardVariant = computed<ArticleCardVariant>(() => props.type === 'archives'
  ? 'compact'
  : 'row')
const listClass = computed(() =>
  props.type === 'archives'
    ? 'grid grid-cols-1 gap-6 xl:grid-cols-2'
    : 'flex flex-col gap-6',
)

const articlesCountKey = computed(() => {
  const queryStr = new URLSearchParams(whereObj.value as Record<string, any>).toString()
  return `articles-count?type=${props.type}&${queryStr}`
})

const { data: fetchedTotal } = await useFetch('/api/articles/count', {
  key: articlesCountKey,
  query: whereObj,
  watch: [whereObj],
})
const total = computed(() => fetchedTotal.value
  ? fetchedTotal.value.payload ?? 0
  : 0)

function transformPage(val: string) {
  const page = Number(val)
  return page >= 1 && page <= total.value
    ? page
    : 1
}
const mode = computed({
  get: () => useRoute().query.page
    ? 'replace'
    : 'push',
  set: () => {},
})
const page = useRouteQuery('page', '1', { transform: transformPage, mode })
const pageSize = ref(6)

const fetchArticleQuery = computed(() => ({
  page: page.value,
  pageSize: pageSize.value,
  ...whereObj.value,
}))

const articlesListKey = computed(() => {
  const queryStr = new URLSearchParams(fetchArticleQuery.value as Record<string, any>).toString()
  return `articles-list?type=${props.type}&${queryStr}`
})

const { data: fetchedArticleData } = await useFetch('/api/articles/list', {
  key: articlesListKey,
  query: fetchArticleQuery,
  watch: [fetchArticleQuery],
})

const articleData = computed(() => fetchedArticleData.value
  ? fetchedArticleData.value.payload ?? []
  : [])

const articleCards = computed<ArticleCardProps[]>(() =>
  articleData.value.map((article) => {
    return {
      to: article.to,
      title: article.title,
      description: article.description || '暂无简介',
      image: article.displayImage,
      imageSource: article.displayImageSource,
      tags: article.tags,
      publishedAt: article.publishedAt,
      editedAt: article.editedAt,
      wordCount: article.wordCount,
    }
  }),
)
</script>

<template>
  <div class="size-full flex flex-col">
    <div class="flex-1">
      <div :class="listClass">
        <ArticleCard
          v-for="(card, index) in articleCards"
          :key="`${card.title}-${index}`"
          v-bind="{ ...card, index }"
          :variant="cardVariant"
        />
      </div>
    </div>
    <div class="sticky bottom-5 mx-auto mt-5 w-fit">
      <HanaPaginator v-model="page" :total="total" />
    </div>
  </div>
</template>
