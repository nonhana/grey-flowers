import { useState } from 'react';

/** 每次 open 从 false → true 递增会话序号，供弹窗或选择器按次重挂载表单与隔离查询缓存 */
export const useOpenSession = (open: boolean): number => {
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);

  if (open && !wasOpen) {
    setWasOpen(true);
    setSession((current) => current + 1);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }

  return session;
};
