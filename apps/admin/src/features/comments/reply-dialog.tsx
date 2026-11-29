import { commentReplyInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateCommentsAfterMutation } from '@/app/server-state/modules/comments';
import { apiErrorMessage } from '@/lib/error-message';
import { toast } from '@/lib/toast';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { Form, TextAreaField } from '@/ui/primitives/field';
import { AlertBanner } from '@/ui/primitives/surface';

const MD_HINT =
  '支持 **粗体**、*斜体*、~~删除线~~、[链接](url)、> 引用、- 列表、`代码` · 最多 2048 字';

export interface ReplyTarget {
  content: string;
  id: number;
  username: string;
}

const ReplyForm = ({ onSent, target }: { onSent: () => void; target: ReplyTarget }) => {
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const sendMutation = useMutation({
    mutationFn: (body: string) => apiClient.comments.reply(target.id, { content: body }),
    onError: (sendError) => {
      setError(apiErrorMessage(sendError));
    },
    onSuccess: async () => {
      setSent(true);
      onSent();
      toast.success(`已回复，将通知 ${target.username}`);
      await invalidateCommentsAfterMutation();
    },
  });

  const send = () => {
    const parsed = commentReplyInputSchema.safeParse({ content });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '回复发送失败');
      return;
    }
    setError(null);
    sendMutation.mutate(parsed.data.content);
  };

  return (
    <Form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <blockquote
        className="
          line-clamp-3 rounded-control border-l-3 border-accent-focus bg-ground px-3.5 py-2.5
          text-caption text-ink-muted
        "
      >
        {target.content}
      </blockquote>

      <TextAreaField
        description={MD_HINT}
        label="回复内容"
        onChange={setContent}
        placeholder="写下你的回复…"
        rows={5}
        value={content}
      />

      {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

      <div className="flex justify-end gap-2">
        <Button
          disabled={sent || sendMutation.isPending}
          onClick={onSent}
          tone="outline"
          type="button"
        >
          取消
        </Button>
        <Button busy={sendMutation.isPending} disabled={sent} tone="primary" type="submit">
          发送回复
        </Button>
      </div>
    </Form>
  );
};

export const ReplyDialog = ({
  onClose,
  onExited,
  open,
  session,
  target,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  session: number;
  target: ReplyTarget | null;
}) => (
  <AppDialog
    onExited={onExited}
    onOpenChange={(nextOpen) => {
      if (!nextOpen) onClose();
    }}
    open={open}
    size="form"
    title={target ? `回复 ${target.username}` : '回复'}
  >
    {target ? <ReplyForm key={session} onSent={onClose} target={target} /> : null}
  </AppDialog>
);
