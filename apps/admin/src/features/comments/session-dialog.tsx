import type { CommentAdmin, CommentAdminTree } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateCommentsAfterMutation } from '@/app/server-state/modules/comments';
import { useIsDesktop } from '@/hooks/use-media-query';
import { toast, toastError } from '@/lib/toast';
import { Button } from '@/ui/primitives/button';
import { AppDrawer } from '@/ui/primitives/drawer';
import { Form, TextAreaField } from '@/ui/primitives/field';

import { CommentBody } from './comment-card';
import { commentPageUrl } from './display';

const QuickReplyForm = ({ comment }: { comment: CommentAdminTree }) => {
  const [quickContent, setQuickContent] = useState('');

  const replyMutation = useMutation({
    mutationFn: (body: string) => apiClient.comments.reply(comment.id, { content: body }),
    onError: (error) => {
      toastError(error);
    },
    onSuccess: async () => {
      setQuickContent('');
      toast.success(`已回复，将通知 ${comment.author.username}`);
      await invalidateCommentsAfterMutation();
    },
  });

  const sendQuickReply = () => {
    const body = quickContent.trim();
    if (!body) return;
    replyMutation.mutate(body);
  };

  return (
    <Form
      className="grid w-full gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        sendQuickReply();
      }}
    >
      <TextAreaField
        label="快捷回复"
        onChange={setQuickContent}
        placeholder={`向 ${comment.author.username} 回复…`}
        rows={2}
        value={quickContent}
      />
      <div className="flex justify-end">
        <Button
          busy={replyMutation.isPending}
          disabled={!quickContent.trim()}
          size="sm"
          tone="primary"
          type="submit"
        >
          发送回复
        </Button>
      </div>
    </Form>
  );
};

export const SessionDialog = ({
  comment,
  onClose,
  onDelete,
  onExited,
  onReply,
  open,
  session,
}: {
  comment: CommentAdminTree | null;
  onClose: () => void;
  onDelete: (target: CommentAdmin) => void;
  onExited?: () => void;
  onReply: (target: CommentAdmin) => void;
  open: boolean;
  session: number;
}) => {
  const isDesktop = useIsDesktop();
  const sessionCount = comment ? 1 + comment.childrenCount : 0;

  return (
    <AppDrawer
      footer={comment ? <QuickReplyForm comment={comment} key={session} /> : undefined}
      onExited={onExited}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      open={open}
      side={isDesktop ? 'right' : 'bottom'}
      title="评论会话"
    >
      {comment ? (
        <div className="grid gap-5">
          <div className="flex min-w-0 items-center gap-2 font-mono text-caption text-ink-subtle">
            <span className="min-w-0 truncate" title={comment.path}>
              {comment.path}
            </span>
            <a
              aria-label="在访客页打开"
              className="
                inline-flex shrink-0 items-center text-ink-subtle transition-colors
                duration-feedback ease-out-soft
                mouse:hover:text-accent-solid
              "
              href={commentPageUrl(comment.path)}
              rel="noreferrer noopener"
              target="_blank"
            >
              <ExternalLink aria-hidden className="size-3" />
            </a>
            <span className="ml-auto shrink-0">共 {sessionCount} 条</span>
          </div>

          <CommentBody
            actions={{
              onDelete: () => onDelete(comment),
              onReply: () => onReply(comment),
            }}
            author={comment.author}
            comment={comment}
            hidePath
          />

          {comment.children.length > 0 ? (
            <div className="grid gap-3.5 border-l-2 border-line-subtle pl-4">
              {comment.children.map((child) => (
                <CommentBody
                  actions={{
                    onDelete: () => onDelete(child),
                    onReply: () => onReply(child),
                  }}
                  author={child.author}
                  comment={child}
                  hidePath
                  isChild
                  key={child.id}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </AppDrawer>
  );
};
