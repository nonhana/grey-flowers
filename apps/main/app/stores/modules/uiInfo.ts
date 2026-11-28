import { breakpointsTailwind } from '@vueuse/core';

export const useUIInfoStore = defineStore('ui-info', () => {
  const breakpoints = useBreakpoints(breakpointsTailwind);

  const scrollTop = ref(0);
  const scrollHeight = ref(0);
  const clientHeight = ref(0);

  const setScrollTop = (val: number) => {
    scrollTop.value = val;
  };

  const setScrollHeight = (val: number) => {
    scrollHeight.value = val;
  };

  const setClientHeight = (val: number) => {
    clientHeight.value = val;
  };

  return {
    breakpoints,
    scrollTop,
    scrollHeight,
    clientHeight,
    setScrollTop,
    setScrollHeight,
    setClientHeight,
  };
});
