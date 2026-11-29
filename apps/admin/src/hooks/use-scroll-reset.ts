import type { RefObject } from 'react';
import { useEffect } from 'react';

/** 列表筛选或分页参数变化时将滚动容器复位到顶部 */
export const useScrollReset = <T extends HTMLElement>(
  container: RefObject<T | null>,
  deps: ReadonlyArray<unknown>,
) => {
  const resetKey = JSON.stringify(deps);

  // 外部系统同步：列表筛选或分页键变化时把滚动容器复位至顶部
  useEffect(() => {
    if (!resetKey) return;
    container.current?.scrollTo({ behavior: 'instant', top: 0 });
  }, [container, resetKey]);
};
