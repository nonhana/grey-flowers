import type { ActivityPublic } from '@grey-flowers/contracts';
import type { Ref } from 'vue';

interface Options {
  activities: Readonly<Ref<ReadonlyArray<ActivityPublic>>>;
  ensureItemLoaded: (id: number) => Promise<boolean>;
}

const parseActivityId = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export const useRecentlyDetailRoute = (options: Options) => {
  const route = useRoute();
  const router = useRouter();

  const {
    item: detailActivity,
    error: detailErrorMessage,
    notFound: detailNotFound,
    fetchById,
    reset: resetDetail,
  } = useActivityDetail();

  const curActivityId = ref<number | null>(null);
  let locateSessionId = 0;

  const listedActivity = computed(() =>
    options.activities.value.find((item) => item.id === curActivityId.value),
  );
  const resolvedActivity = computed<ActivityPublic | undefined>(
    () => listedActivity.value ?? detailActivity.value ?? undefined,
  );

  const detailStatus = computed<ActivityDetailStatus>(() => {
    if (curActivityId.value === null) return 'idle';
    if (resolvedActivity.value) return 'ready';
    if (detailNotFound.value) return 'notFound';
    if (detailErrorMessage.value) return 'error';
    return 'loading';
  });

  const dialogVisible = computed<boolean>({
    get: () => curActivityId.value !== null,
    set: (next) => {
      if (next || curActivityId.value === null) return;
      const nextQuery = { ...route.query };
      delete nextQuery.id;
      void router.replace({ query: nextQuery });
    },
  });

  const resetCurrent = () => {
    locateSessionId += 1;
    curActivityId.value = null;
    resetDetail();
  };

  const locateActivityInList = async (id: number, sessionId: number) => {
    const found = await options.ensureItemLoaded(id);
    if (sessionId !== locateSessionId || curActivityId.value !== id) return;
    if (!found) return;

    await nextTick();
    if (sessionId !== locateSessionId || curActivityId.value !== id) return;

    const target = document.querySelector<HTMLElement>(`[data-recently-activity-id="${id}"]`);
    scrollToElementInWrapper(target);
  };

  const openActivityById = async (id: number) => {
    const sessionId = ++locateSessionId;
    curActivityId.value = id;
    void fetchById(id);
    void locateActivityInList(id, sessionId);
  };

  const retryDetail = async () => {
    if (curActivityId.value !== null) await openActivityById(curActivityId.value);
  };

  const activateFromCurrentRoute = async () => {
    const initialId = parseActivityId(route.query.id);
    if (initialId === null) return false;
    await openActivityById(initialId);
    return true;
  };

  watch(
    () => route.query.id,
    (newId) => {
      const nextId = parseActivityId(newId);
      if (nextId === null) {
        resetCurrent();
        return;
      }
      if (nextId === curActivityId.value) return;
      void openActivityById(nextId);
    },
  );

  return {
    dialogVisible,
    detailStatus,
    resolvedActivity,
    detailErrorMessage,
    curActivityId,
    activateFromCurrentRoute,
    retryDetail,
  };
};
