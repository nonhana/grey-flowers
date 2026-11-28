interface OverlayStackEntry {
  id: string;
  navigationMode: OverlayNavigationMode;
  close: () => void;
}

const OVERLAY_HISTORY_STATE_KEY = '__hanaOverlayId';

const getCurrentHistoryOverlayId = () => {
  if (typeof window === 'undefined') return null;

  const state: unknown = window.history.state;
  if (!state || typeof state !== 'object') return null;

  const overlayId: unknown = Reflect.get(state, OVERLAY_HISTORY_STATE_KEY);
  return typeof overlayId === 'string' ? overlayId : null;
};

const pushOverlayHistory = (id: string) => {
  if (typeof window === 'undefined') return;

  const currentState: unknown = window.history.state;
  const baseState =
    currentState && typeof currentState === 'object'
      ? (currentState as Record<string, unknown>)
      : {};

  window.history.pushState(
    {
      ...baseState,
      [OVERLAY_HISTORY_STATE_KEY]: id,
    },
    '',
    window.location.href,
  );
};

export const useDialogStore = defineStore('dialog', () => {
  const overlayStack = shallowRef<Array<OverlayStackEntry>>([]);
  const ignoredPopstateCount = ref(0);
  const popstateClosingIds = shallowRef(new Set<string>());
  const dialogCount = computed(() => overlayStack.value.length);

  let popstateBound = false;

  const getDialogCount = () => dialogCount.value;

  const registerOverlay = (entry: OverlayStackEntry) => {
    if (overlayStack.value.some((item) => item.id === entry.id)) return;

    overlayStack.value = [...overlayStack.value, entry];
  };

  const unregisterOverlay = (id: string) => {
    overlayStack.value = overlayStack.value.filter((item) => item.id !== id);
    popstateClosingIds.value.delete(id);
  };

  const getOverlayIndex = (id: string) => overlayStack.value.findIndex((item) => item.id === id);

  const isTopOverlay = (id: string) => overlayStack.value.at(-1)?.id === id;

  const getTopOverlay = () => overlayStack.value.at(-1) ?? null;

  const ignoreNextPopstate = () => {
    ignoredPopstateCount.value += 1;
  };

  const shouldCleanupHistoryOnClose = (id: string, navigationMode: OverlayNavigationMode) => {
    if (navigationMode !== 'history') return false;

    if (popstateClosingIds.value.has(id)) {
      popstateClosingIds.value.delete(id);
      return false;
    }

    return getCurrentHistoryOverlayId() === id;
  };

  const cleanupOverlayHistory = () => {
    if (typeof window === 'undefined') return;

    ignoreNextPopstate();
    window.history.back();
  };

  const closeTopOverlayFromPopstate = () => {
    const topOverlay = getTopOverlay();
    if (topOverlay?.navigationMode !== 'history') return;

    popstateClosingIds.value.add(topOverlay.id);
    topOverlay.close();
  };

  const handlePopstate = () => {
    if (ignoredPopstateCount.value > 0) {
      ignoredPopstateCount.value -= 1;
      return;
    }

    closeTopOverlayFromPopstate();
  };

  const ensurePopstateListener = () => {
    if (popstateBound || typeof window === 'undefined') return;

    window.addEventListener('popstate', handlePopstate);
    popstateBound = true;
  };

  return {
    dialogCount,
    overlayStack,
    getDialogCount,
    registerOverlay,
    unregisterOverlay,
    getOverlayIndex,
    isTopOverlay,
    getTopOverlay,
    getCurrentHistoryOverlayId,
    pushOverlayHistory,
    shouldCleanupHistoryOnClose,
    cleanupOverlayHistory,
    ensurePopstateListener,
  };
});
