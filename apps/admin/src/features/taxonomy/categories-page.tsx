import type { AssetDto, CategoryAdmin, CategorySaveInput } from '@grey-flowers/contracts';
import { categorySaveInputSchema } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FolderTree, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

import { apiClient, isApiRequestError } from '@/app/api/index';
import {
  invalidateTaxonomyAfterMutation,
  taxonomyCategoriesOptions,
} from '@/app/server-state/modules/taxonomy';
import { useDialog } from '@/hooks/use-dialog';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { AppDialog, ConfirmDialog } from '@/ui/primitives/dialog';
import { controlClass, FieldLabel, TextField } from '@/ui/primitives/field';
import {
  AlertBanner,
  Bone,
  PageHeader,
  PageShell,
  RowStack,
  StateBlock,
} from '@/ui/primitives/surface';
import { AssetPickerDialog } from '@/widgets/asset-picker';

const CategoryRowSkeleton = () => (
  <div aria-hidden className="flex items-center gap-4 px-5 py-3.5">
    <Bone className="size-12 shrink-0 rounded-thumb" />
    <div className="grid min-w-0 flex-1 gap-1.5">
      <Bone className="h-4.5 w-40" />
      <Bone className="h-3.5 w-20" />
    </div>
    <div className="flex shrink-0 gap-1.5">
      <Bone className="size-8 rounded-pill" />
      <Bone className="size-8 rounded-pill" />
    </div>
  </div>
);

interface CategoryForm {
  cover: string;
  coverAssetId: number | null;
  name: string;
}

const EMPTY_FORM: CategoryForm = { cover: '', coverAssetId: null, name: '' };

export const CategoriesPage = () => {
  const categoriesQuery = useQuery(taxonomyCategoriesOptions());
  const items = categoriesQuery.data?.items ?? [];
  const loading = categoriesQuery.isPending;
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CategoryAdmin | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const deleteDialog = useDialog<CategoryAdmin>();

  const saveMutation = useMutation({
    mutationFn: ({ input, target }: { input: CategorySaveInput; target: CategoryAdmin | null }) =>
      target
        ? apiClient.taxonomy.updateCategory(target.id, input)
        : apiClient.taxonomy.createCategory(input),
    onError: (saveError, { input }) => {
      setError(
        isApiRequestError(saveError, 'CONFLICT')
          ? `已经有一个叫「${input.name}」的分类了`
          : isApiRequestError(saveError)
            ? saveError.message
            : '保存失败，请重试',
      );
    },
    onSuccess: async (_data, { target }) => {
      setDialogOpen(false);
      await invalidateTaxonomyAfterMutation();
      toast.success(target ? '已保存修改' : '分类已创建');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (target: CategoryAdmin) => apiClient.taxonomy.deleteCategory(target.id),
    onError: (deleteError, target) => {
      toastError(deleteError, {
        CONFLICT: `分类「${target.name}」下还有文章，先把它们移到别处再删`,
      });
    },
    onSuccess: async (_data, target) => {
      await invalidateTaxonomyAfterMutation();
      toast.success(`已删除分类「${target.name}」`);
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (category: CategoryAdmin) => {
    setEditing(category);
    setForm({
      cover: category.cover,
      coverAssetId: category.coverAssetId,
      name: category.name,
    });
    setError(null);
    setDialogOpen(true);
  };

  const save = () => {
    const parsed = categorySaveInputSchema.safeParse({
      cover: form.cover,
      coverAssetId: form.coverAssetId,
      name: form.name,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    setError(null);
    saveMutation.mutate({ input: parsed.data, target: editing });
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
          <Button icon={<Plus aria-hidden />} onClick={openCreate} tone="primary">
            新建分类
          </Button>
        }
        count={categoriesQuery.data ? items.length : undefined}
        description="一篇文章只属于一个分类，分类下还有文章时不能删除"
        title="分类"
      />

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <RowStack className="revealing" key="skeleton">
            {Array.from({ length: 4 }, (_, index) => (
              <CategoryRowSkeleton key={index} />
            ))}
          </RowStack>
        ) : items.length === 0 ? (
          <StateBlock
            action={
              <Button icon={<Plus aria-hidden />} onClick={openCreate} tone="primary">
                新建分类
              </Button>
            }
            description="分类是文章的主干目录，会显示在主站导航中"
            icon={<FolderTree aria-hidden />}
            title="还没有分类"
          />
        ) : (
          <RowStack className="revealing" key="content">
            {items.map((category) => (
              <div className="flex items-center gap-4 px-5 py-3.5" key={category.id}>
                <div
                  className="
                    grid size-12 shrink-0 place-items-center overflow-hidden rounded-thumb
                    bg-surface-subtle
                  "
                >
                  {category.cover ? (
                    <AssetImage alt="" className="size-full object-cover" src={category.cover} />
                  ) : (
                    <ImagePlus aria-hidden className="size-4 text-ink-subtle" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-semibold text-ink">{category.name}</p>
                  <p className="font-mono text-caption text-ink-subtle">
                    {category.articleCount} 篇文章
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconButton
                    label={`编辑分类 ${category.name}`}
                    onClick={() => openEdit(category)}
                    size="sm"
                    tone="ghost"
                  >
                    <Pencil aria-hidden />
                  </IconButton>
                  <IconButton
                    className="
                      text-ink-subtle
                      mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
                    "
                    label={`删除分类 ${category.name}`}
                    onClick={() => deleteDialog.open(category)}
                    size="sm"
                    tone="ghost"
                  >
                    <Trash2 aria-hidden />
                  </IconButton>
                </div>
              </div>
            ))}
          </RowStack>
        )}
      </div>

      <AppDialog
        onOpenChange={setDialogOpen}
        open={dialogOpen}
        size="form"
        title={editing ? `编辑「${editing.name}」` : '新建分类'}
      >
        <div className="grid gap-5">
          <TextField
            label="分类名"
            onChange={(value) => setForm((current) => ({ ...current, name: value }))}
            required
            value={form.name}
          />

          <div className="grid gap-2">
            <FieldLabel>封面</FieldLabel>
            {form.cover ? (
              <div className="overflow-hidden rounded-control bg-surface-subtle shadow-ambient">
                <AssetImage
                  alt="分类封面预览"
                  className="aspect-video w-full object-cover"
                  src={form.cover}
                />
              </div>
            ) : null}
            <div className="flex items-center gap-2">
              <Button
                icon={<ImagePlus aria-hidden />}
                onClick={() => setPickerOpen(true)}
                size="sm"
                tone="outline"
              >
                {form.cover ? '更换封面' : '选择封面'}
              </Button>
              {form.cover ? (
                <IconButton
                  label="移除封面"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      cover: '',
                      coverAssetId: null,
                    }))
                  }
                  size="sm"
                  tone="ghost"
                >
                  <X aria-hidden />
                </IconButton>
              ) : null}
            </div>
            <input
              aria-label="分类封面外部 URL"
              className={cn(controlClass, 'font-mono text-caption')}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  cover: event.target.value,
                  coverAssetId: null,
                }))
              }
              placeholder="或粘贴外部封面 URL"
              value={form.cover}
            />
          </div>

          {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

          <div className="flex justify-end gap-2">
            <Button onClick={() => setDialogOpen(false)} tone="outline">
              取消
            </Button>
            <Button busy={saveMutation.isPending} onClick={save} tone="primary">
              {editing ? '保存修改' : '创建'}
            </Button>
          </div>
        </div>
      </AppDialog>

      <ConfirmDialog
        busy={deleteMutation.isPending}
        confirmLabel="删除分类"
        description={
          deleteDialog.data
            ? deleteDialog.data.articleCount > 0
              ? `「${deleteDialog.data.name}」下还有 ${String(deleteDialog.data.articleCount)} 篇文章，需要先移到别的分类`
              : `「${deleteDialog.data.name}」下没有文章，可以安全删除`
            : ''
        }
        onConfirm={remove}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title={deleteDialog.data ? `删除分类「${deleteDialog.data.name}」？` : ''}
        tone="destructive"
      />

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset: AssetDto) => {
          setForm((current) => ({
            ...current,
            cover: asset.deliveryUrl,
            coverAssetId: asset.id,
          }));
          setPickerOpen(false);
        }}
        open={pickerOpen}
        title="选择分类封面"
      />
    </PageShell>
  );
};
