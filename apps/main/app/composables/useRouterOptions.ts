interface RouteScrollTarget {
  path: string;
  fullPath: string;
  hash: string;
}

const blackList = new Set(['/recently']);

const scrollPositions = new Map<string, number>();

const getCurrentScrollPosition = () => {
  const contentWrapper = document.getElementById('global-scroll-view-wrapper');
  if (!contentWrapper) return 0;
  return contentWrapper.scrollTop || 0;
};

const saveScrollPosition = (path: string, position: number) => {
  scrollPositions.set(path, position);
};

const getSavedScrollPosition = (path: string) => scrollPositions.get(path) ?? 0;

const scrollTo = (position: number, behavior: 'smooth' | 'instant' = 'smooth') => {
  const contentWrapper = document.getElementById('global-scroll-view-wrapper');
  if (contentWrapper) {
    contentWrapper.scrollTo({
      top: position,
      behavior,
    });
  }
};

const scrollToElement = (hash: string, maxRetries = 10, currentRetry = 0) => {
  const element = document.querySelector(hash);

  if (element) {
    void nextTick(() => {
      const rect = element.getBoundingClientRect();
      const containerElement = document.getElementById('global-scroll-view');
      if (containerElement) {
        const containerRect = containerElement.getBoundingClientRect();
        const targetPosition = rect.top - containerRect.top + getCurrentScrollPosition() - 100;
        scrollTo(Math.max(0, targetPosition));
      }
    });
  } else if (currentRetry < maxRetries) {
    setTimeout(() => {
      scrollToElement(hash, maxRetries, currentRetry + 1);
    }, 100);
  }
};

export const useRouterOptions = () => {
  const route = useRoute();

  const handleRouteScroll = (to: RouteScrollTarget, from: RouteScrollTarget | null) => {
    if (from && !blackList.has(from.path)) {
      const currentPosition = getCurrentScrollPosition();
      saveScrollPosition(from.fullPath, currentPosition);
    }

    void nextTick(() => {
      if (blackList.has(to.path)) {
        return;
      }

      if (to.hash) {
        scrollToElement(to.hash);
        return;
      }

      if (to.path === from?.path && to.fullPath === from.fullPath) {
        scrollTo(0);
        return;
      }

      const savedPosition = getSavedScrollPosition(to.fullPath);
      scrollTo(savedPosition);
    });
  };

  let previousRoute: RouteScrollTarget = route;

  watch(
    () => route.fullPath,
    () => {
      handleRouteScroll(route, previousRoute);
      previousRoute = { path: route.path, fullPath: route.fullPath, hash: route.hash };
    },
  );

  onMounted(() => {
    if (route.hash) {
      setTimeout(() => {
        scrollToElement(route.hash);
      }, 300);
    } else if (!blackList.has(route.path)) {
      const savedPosition = getSavedScrollPosition(route.fullPath);
      if (savedPosition > 0) {
        void nextTick(() => {
          scrollTo(savedPosition);
        });
      }
    }
  });

  onBeforeUnmount(() => {
    if (!blackList.has(route.path)) {
      const currentPosition = getCurrentScrollPosition();
      saveScrollPosition(route.fullPath, currentPosition);
    }
  });
};
