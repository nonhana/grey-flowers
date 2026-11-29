import type { TagAdmin } from '@grey-flowers/contracts';
import { tagCreateInputSchema } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus, Tags as TagsIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import {
  invalidateTaxonomyAfterMutation,
  taxonomyTagsOptions,
} from '@/app/server-state/modules/taxonomy';
import { useDialog } from '@/hooks/use-dialog';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { Button, IconButton } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import { controlClass } from '@/ui/primitives/field';
import {
  AlertBanner,
  Bone,
  PageHeader,
  PageShell,
  RowStack,
  StateBlock,
} from '@/ui/primitives/surface';

const TagRowSkeleton = () => (
  <div aria-hidden className="flex items-center justify-between gap-3 px-5 py-3.5">
    <div className="grid min-w-0 gap-1.5">
      <Bone className="h-4.5 w-32" />
      <Bone className="h-3.5 w-20" />
    </div>
    <Bone className="size-8 shrink-0 rounded-pill" />
  </div>
);

export const TagsPage = () => {
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [newName, setNewName] = useState('');
  const tagsQuery = useQuery(taxonomyTagsOptions(unusedOnly));
  const items = tagsQuery.data?.items ?? [];
  const loading = tagsQuery.isPending;
  const deleteDialog = useDialog<TagAdmin>();

  const createMutation = useMutation({
    mutationFn: (name: string) => apiClient.taxonomy.createTag(name),
    onError: (createError, name) => {
      toastError(createError, {
        CONFLICT: `已经有一个叫「${name}」的标签了`,
      });
    },
    onSuccess: async (_data, name) => {
      setNewName('');
      await invalidateTaxonomyAfterMutation();
      toast.success(`已创建标签「${name}」`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (target: TagAdmin) => apiClient.taxonomy.deleteTag(target.id),
    onError: (deleteError) => {
      toastError(deleteError);
    },
    onSuccess: async (_data, target) => {
      await invalidateTaxonomyAfterMutation();
      toast.success(`已删除标签「${target.name}」`);
    },
  });

  const create = () => {
    const parsed = tagCreateInputSchema.safeParse({ name: newName });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? '创建失败');
      return;
    }
    createMutation.mutate(parsed.data.name);
  };

  const remove = () => {
    const target = deleteDialog.data;
    if (!target) return;
    deleteDialog.dismiss();
    deleteMutation.mutate(target);
  };

  return (
    <PageShell scroll="child" width="narrow">
      <PageHeader
        actions={
          <button
            aria-pressed={unusedOnly}
            className={cn(
              `
                inline-flex h-10 press items-center rounded-pill border px-4 text-label font-medium
                transition-colors duration-feedback ease-out-soft
              `,
              unusedOnly
                ? 'border-local-line bg-local-surface text-local-ink'
                : `
                  border-line bg-surface text-ink-muted shadow-ambient
                  mouse:hover:border-accent-line mouse:hover:bg-accent-wash
                  mouse:hover:text-accent-solid
                `,
            )}
            onClick={() => setUnusedOnly((current) => !current)}
            type="button"
          >
            只看未使用
          </button>
        }
        count={tagsQuery.data ? items.length : undefined}
        description="标签是文章之间的横向联系，删除标签不会影响文章本身"
        title="标签"
      />

      <div className="mt-5 flex items-center gap-2">
        <input
          aria-label="新标签名"
          className={controlClass}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) create();
          }}
          placeholder="输入新标签名，回车创建"
          value={newName}
        />
        <Button
          busy={createMutation.isPending}
          disabled={!newName.trim()}
          icon={<Plus aria-hidden />}
          onClick={create}
          size="lg"
          tone="primary"
        >
          创建
        </Button>
      </div>

      {tagsQuery.error ? (
        <AlertBanner className="mt-3" tone="danger">
          {tagsQuery.error.message}
        </AlertBanner>
      ) : null}

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <RowStack className="revealing" key="skeleton">
            {Array.from({ length: 5 }, (_, index) => (
              <TagRowSkeleton key={index} />
            ))}
          </RowStack>
        ) : items.length === 0 ? (
          <StateBlock
            description={
              unusedOnly
                ? '每个标签都至少挂着一篇文章'
                : '在上方输入框敲名字回车，或在写作台属性抽屉中直接新建标签'
            }
            icon={<TagsIcon aria-hidden />}
            title={unusedOnly ? '没有闲置的标签' : '还没有标签'}
          />
        ) : (
          <RowStack className="revealing" key="content">
            {items.map((tag) => (
              <div className="flex items-center justify-between gap-3 px-5 py-3.5" key={tag.id}>
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold text-ink">{tag.name}</p>
                  <p className="font-mono text-caption text-ink-subtle">
                    {tag.articleCount} 篇文章
                  </p>
                </div>
                <IconButton
                  className="
                    text-ink-subtle
                    mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
                  "
                  label={`删除标签 ${tag.name}`}
                  onClick={() => deleteDialog.open(tag)}
                  size="sm"
                  tone="ghost"
                >
                  <Trash2 aria-hidden />
                </IconButton>
              </div>
            ))}
          </RowStack>
        )}
      </div>

      <ConfirmDialog
        busy={deleteMutation.isPending}
        confirmLabel="删除标签"
        description={
          deleteDialog.data
            ? `引用「${deleteDialog.data.name}」的 ${String(deleteDialog.data.articleCount)} 篇文章会解除此标签，文章本身不受影响`
            : ''
        }
        onConfirm={remove}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title={deleteDialog.data ? `删除标签「${deleteDialog.data.name}」？` : ''}
        tone="destructive"
      />
    </PageShell>
  );
};
