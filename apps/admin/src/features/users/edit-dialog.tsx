import type { UserAdminSummary, UserRole } from '@grey-flowers/contracts';
import { userUpdateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateUsersAfterMutation } from '@/app/server-state/modules/users';
import { toast, toastError } from '@/lib/toast';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { Form, TextField } from '@/ui/primitives/field';
import { SelectField } from '@/ui/primitives/select';
import { AlertBanner } from '@/ui/primitives/surface';

import { ROLE_LABELS, ROLE_OPTIONS } from './display';

interface EditDraft {
  email: string;
  role: UserRole;
  site: string;
  username: string;
}

const EditFields = ({
  draft,
  roleChanged,
  setField,
}: {
  draft: EditDraft;
  roleChanged: boolean;
  setField: <K extends keyof EditDraft>(key: K) => (value: EditDraft[K]) => void;
}) => (
  <div className="grid gap-4">
    <TextField label="用户名" onChange={setField('username')} value={draft.username} />
    <TextField label="邮箱" onChange={setField('email')} type="email" value={draft.email} />
    <TextField
      description="留空将清空个人主页链接"
      label="个人主页（可选）"
      onChange={setField('site')}
      placeholder="https://example.com"
      value={draft.site}
    />
    <SelectField
      allowAll={false}
      label="角色"
      onChange={(role) => {
        if (role) setField('role')(role);
      }}
      optionLabels={ROLE_LABELS}
      options={ROLE_OPTIONS}
      value={draft.role}
    />
    {roleChanged ? (
      <AlertBanner tone="warn">变更角色将使其全部会话立即失效，该用户需重新登录</AlertBanner>
    ) : null}
  </div>
);

const EditUserBody = ({ onClose, user }: { onClose: () => void; user: UserAdminSummary }) => {
  const [draft, setDraft] = useState<EditDraft>({
    email: user.email,
    role: user.role,
    site: user.site ?? '',
    username: user.username,
  });

  const roleChanged = draft.role !== user.role;

  const saveMutation = useMutation({
    mutationFn: (input: {
      email?: string;
      role?: UserRole;
      site: string | null;
      username?: string;
    }) => apiClient.users.update(user.id, input),
    onError: (error) => {
      toastError(error);
    },
    onSuccess: async () => {
      toast.success('已保存用户资料');
      onClose();
      await invalidateUsersAfterMutation();
    },
  });

  const setField =
    <K extends keyof EditDraft>(key: K) =>
    (value: EditDraft[K]) => {
      setDraft((current) => ({ ...current, [key]: value }));
    };

  const submit = () => {
    const username = draft.username.trim();
    const email = draft.email.trim();
    const site = draft.site.trim() === '' ? null : draft.site.trim();

    const input = {
      ...(username !== user.username ? { username } : {}),
      ...(email !== user.email ? { email } : {}),
      site,
      ...(draft.role !== user.role ? { role: draft.role } : {}),
    };
    const parsed = userUpdateInputSchema.safeParse(input);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    saveMutation.mutate({ ...parsed.data, site });
  };

  return (
    <Form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <EditFields draft={draft} roleChanged={roleChanged} setField={setField} />
      <div className="flex justify-end gap-2">
        <Button disabled={saveMutation.isPending} onClick={onClose} tone="outline" type="button">
          取消
        </Button>
        <Button busy={saveMutation.isPending} tone="primary" type="submit">
          保存修改
        </Button>
      </div>
    </Form>
  );
};

export const EditUserDialog = ({
  onClose,
  onExited,
  open,
  session,
  user,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  session: number;
  user: UserAdminSummary | null;
}) => (
  <AppDialog
    onExited={onExited}
    onOpenChange={(nextOpen) => {
      if (!nextOpen) onClose();
    }}
    open={open}
    size="form"
    title="编辑用户"
  >
    {user ? <EditUserBody key={session} onClose={onClose} user={user} /> : null}
  </AppDialog>
);
