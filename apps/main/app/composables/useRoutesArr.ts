const firstQueryString = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value.length > 0 ? value : undefined;
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return value[0];
  }
  return undefined;
};

const specialRoutesHandler = [
  {
    name: 'tagFilter',
    route: '/articles/tags/filter',
    transform: (to: string, routeQuery: Record<string, unknown>) => {
      const tag = firstQueryString(routeQuery.tag);
      return {
        to: `${to}?tag=${tag ?? ''}`,
        title: tag ?? 'Unknown Tag',
      };
    },
  },
];

const transformSpecialRoute = (to: string, routeQuery: Record<string, unknown>) => {
  const special = specialRoutesHandler.find((r) => r.route === to);
  return special ? special.transform(to, routeQuery) : null;
};

export const useRoutesArr = () => {
  const route = useRoute();
  const { path, query } = toRefs(route);

  const routeArr = computed(() => {
    if (!path.value) return [];

    const splitPath = path.value
      .split('/')
      .filter(Boolean)
      .reduce<Array<string>>((acc, cur) => {
        acc.push(`${acc.at(-1) ?? ''}/${cur}`);
        return acc;
      }, []);

    return splitPath.map((to) => {
      const specialRoute = transformSpecialRoute(to, query.value);
      if (specialRoute) {
        return specialRoute;
      }

      return {
        to,
        title: decodeURIComponent(to.split('/').pop() ?? ''),
      };
    });
  });

  return routeArr;
};
