import { beforeEach, describe, expect, it, vi } from 'vitest';

import { bootstrapAdminApp } from './bootstrap';

const api = vi.hoisted(() => ({ setSessionExpiredHandler: vi.fn<() => void>() }));

const restoreSession = vi.hoisted(() => vi.fn<() => Promise<void>>(() => Promise.resolve()));

vi.mock('@/app/api/index', () => ({ apiClient: api }));

vi.mock('@/store/auth', () => ({
  useAuthStore: {
    getState: () => ({
      decideSessionExpired: vi.fn<() => void>(),
      restoreSession,
    }),
  },
}));

describe('bootstrapAdminApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('重复调用是幂等的：handler 只注册一次、会话恢复只启动一次', () => {
    bootstrapAdminApp();
    bootstrapAdminApp();
    bootstrapAdminApp();

    expect(api.setSessionExpiredHandler).toHaveBeenCalledTimes(1);
    expect(restoreSession).toHaveBeenCalledTimes(1);
  });
});
