import type { UserAdminSummary } from '@grey-flowers/contracts';

import { ConfirmDialog } from '@/ui/primitives/dialog';

export const UserDeleteConfirm = ({
  busy = false,
  isOpen,
  onCancel,
  onConfirm,
  onExited,
  user,
}: {
  busy?: boolean;
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: (user: UserAdminSummary) => void;
  onExited?: () => void;
  user: UserAdminSummary | null;
}) => (
  <ConfirmDialog
    busy={busy}
    confirmLabel="删除用户"
    description={
      user
        ? `将删除用户「${user.username}」及其发布的 ${
            user.commentCount
          } 条评论；其评论下的全部子回复${
            user.commentCount > 0 ? '（可能包含其他用户的回复）' : ''
          }与相关通知将一并删除，不可恢复`
        : ''
    }
    onConfirm={() => {
      if (user) onConfirm(user);
    }}
    onExited={onExited}
    onOpenChange={(open) => {
      if (!open) onCancel();
    }}
    open={isOpen}
    title={user ? `删除用户「${user.username}」？` : ''}
    tone="destructive"
  />
);
