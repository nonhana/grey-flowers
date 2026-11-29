import { authLoginInputSchema } from '@grey-flowers/contracts';
import { RouterProvider } from '@tanstack/react-router';
import { CloudOff, Flower2, LockKeyhole, RefreshCw, ShieldX } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';

import { cn } from '@/lib/tv';
import { router } from '@/routes/router';
import { useAuth } from '@/store/auth';
import { Button } from '@/ui/primitives/button';
import { Form, TextField } from '@/ui/primitives/field';
import { AlertBanner } from '@/ui/primitives/surface';

const AuthStage = ({ children }: { children: ReactNode }) => (
  <section className="grid min-h-full place-items-center bg-ground px-4 py-10">
    <div className="grid w-full max-w-104 gap-6 rounded-sheet bg-surface p-7 shadow-float">
      {children}
    </div>
  </section>
);

const StatusMark = ({
  children,
  tone,
}: {
  children: ReactNode;
  tone: 'error' | 'waiting' | 'warning';
}) => (
  <span
    className={cn(
      `
        inline-grid size-12 place-items-center justify-self-center rounded-pill
        [&_svg]:size-5
      `,
      tone === 'waiting' &&
        `
          bg-accent-wash text-accent-solid
          [&_svg]:spin-loop
        `,
      tone === 'warning' && 'bg-warn-wash text-warn-ink',
      tone === 'error' && 'bg-danger-wash text-danger-ink',
    )}
  >
    {children}
  </span>
);

const BrandHeader = () => (
  <div className="flex items-center gap-2.5">
    <Flower2 aria-hidden className="size-6 shrink-0 text-accent-brand" />
    <span className="text-title-sm font-medium text-accent-solid">Grey Flowers</span>
  </div>
);

const LoadingScreen = () => (
  <AuthStage>
    <div aria-live="polite" className="grid gap-4 py-4 text-center">
      <StatusMark tone="waiting">
        <RefreshCw aria-hidden />
      </StatusMark>
      <h1 className="text-title-sm font-semibold text-ink">正在确认身份</h1>
    </div>
  </AuthStage>
);

const LoginScreen = ({ error, isSubmitting }: { error?: string; isSubmitting: boolean }) => {
  const { signIn } = useAuth();
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<string | null>(null);

  return (
    <AuthStage>
      <BrandHeader />
      <div className="grid gap-1.5">
        <h1 className="text-headline font-semibold text-ink">创作书桌</h1>
        <p className="text-body text-ink-muted">欢迎回来 Hana 酱</p>
      </div>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          const parsed = authLoginInputSchema.safeParse({ account, password });
          if (!parsed.success) {
            setInvalid(parsed.error.issues[0]?.message ?? '请检查账号与密码');
            return;
          }
          setInvalid(null);
          void signIn(parsed.data);
        }}
      >
        <TextField
          autoComplete="username"
          label="邮箱或用户名"
          name="account"
          onChange={setAccount}
          placeholder="name@example.com"
          required
          type="text"
          value={account}
        />
        <TextField
          autoComplete="current-password"
          label="密码"
          name="password"
          onChange={setPassword}
          required
          type="password"
          value={password}
        />
        {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}
        {invalid ? <AlertBanner tone="danger">{invalid}</AlertBanner> : null}
        <Button
          busy={isSubmitting}
          className="mt-1 w-full"
          icon={<LockKeyhole aria-hidden />}
          size="lg"
          tone="primary"
          type="submit"
        >
          登录
        </Button>
      </Form>
    </AuthStage>
  );
};

const ForbiddenScreen = () => {
  const { useAnotherAccount } = useAuth();

  return (
    <AuthStage>
      <div className="grid gap-4 py-2 text-center" role="alert">
        <StatusMark tone="warning">
          <ShieldX aria-hidden />
        </StatusMark>
        <h1 className="text-title-sm font-semibold text-ink">此账户没有后台权限</h1>
        <p className="text-body text-ink-muted">请切换为管理员账户</p>
        <Button className="mt-1 justify-self-center" onClick={useAnotherAccount} tone="primary">
          使用其他账户
        </Button>
      </div>
    </AuthStage>
  );
};

const NetworkErrorScreen = ({ error }: { error: string }) => {
  const { retry } = useAuth();

  return (
    <AuthStage>
      <div className="grid gap-4 py-2 text-center" role="alert">
        <StatusMark tone="error">
          <CloudOff aria-hidden />
        </StatusMark>
        <h1 className="text-title-sm font-semibold text-ink">暂时无法连接服务</h1>
        <p className="text-body text-ink-muted">{error}</p>
        <Button
          className="mt-1 justify-self-center"
          icon={<RefreshCw aria-hidden />}
          onClick={() => void retry()}
          tone="primary"
        >
          重试
        </Button>
      </div>
    </AuthStage>
  );
};

export const AdminShell = () => {
  const { isSubmitting, state } = useAuth();

  switch (state.status) {
    case 'checking':
      return <LoadingScreen />;
    case 'unauthenticated':
      return <LoginScreen error={state.error} isSubmitting={isSubmitting} />;
    case 'forbidden':
      return <ForbiddenScreen />;
    case 'network-error':
      return <NetworkErrorScreen error={state.error} />;
    case 'authenticated':
      return <RouterProvider router={router} />;
    default:
      return state satisfies never;
  }
};
