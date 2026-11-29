import type { UserRole } from '@grey-flowers/contracts';

export const ROLE_OPTIONS = ['USER', 'ADMIN'] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: '管理员',
  USER: '用户',
};
