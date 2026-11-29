import type { ArticleSnapshot, CategoryAdmin, TagAdmin } from '@grey-flowers/contracts';
import { useNavigate } from '@tanstack/react-router';
import {
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Trash2,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';

import { useDialog } from '@/hooks/use-dialog';
import { useIsDesktop } from '@/hooks/use-media-query';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import type { Editor } from '@/store/article-editor';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { MultiCombobox } from '@/ui/primitives/combobox';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import { AppDrawer } from '@/ui/primitives/drawer';
import { controlClass, FieldLabel, TextField } from '@/ui/primitives/field';
import { MetaLine, PublishBadge } from '@/ui/primitives/surface';
import { AssetPickerDialog } from '@/widgets/asset-picker';

import { slugFromTo } from '../display';

type PendingConfirm =
  | { kind: 'delete' }
  | { kind: 'publish' }
  | { kind: 'restore'; snapshot: ArticleSnapshot }
  | { kind: 'unpublish' };

const CONFIRM_COPY: Record<
  PendingConfirm['kind'],
  { confirmLabel: string; description: string; title: string; tone: 'destructive' | 'primary' }
> = {
  delete: {
    confirmLabel: '删除文章',
    description: '文章将从主站与后台永久移除，正文与封面引用的资产保留在资产库中',
    title: '删除这篇文章？',
    tone: 'destructive',
  },
  publish: {
    confirmLabel: '发布',
    description: '发布后这篇文章将立即对主站读者可见',
    title: '发布到主站？',
    tone: 'primary',
  },
  restore: {
    confirmLabel: '恢复此版本',
    description: '恢复后会生成新的修订版本，当前内容仍可在快照中找回',
    title: '恢复到这个旧版本？',
    tone: 'primary',
  },
  unpublish: {
    confirmLabel: '下架',
    description: '下架后主站不再显示这篇文章，内容与历史快照均保留',
    title: '从主站下架？',
    tone: 'destructive',
  },
};

const FieldSection = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="grid gap-2">
    <FieldLabel>{label}</FieldLabel>
    {children}
  </div>
);

const VersionHistory = ({
  editor,
  onRequestRestore,
}: {
  editor: Editor;
  onRequestRestore: (snapshot: ArticleSnapshot) => void;
}) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>版本快照</FieldLabel>
        <Button
          disabled={editor.article === null}
          icon={<History aria-hidden />}
          onClick={() => void editor.loadVersions()}
          size="sm"
          tone="ghost"
        >
          {editor.versions === null ? '加载快照' : '刷新'}
        </Button>
      </div>

      {editor.versions === null ? null : editor.versions.length === 0 ? (
        <p className="text-caption text-ink-subtle">发布、下架或冲突覆盖时会自动保留快照</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {editor.versions.map((snapshot) => {
            const expanded = expandedId === snapshot.id;
            return (
              <li
                className="rounded-control border border-line-subtle bg-surface-subtle p-3"
                key={snapshot.id}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-micro text-ink-subtle">
                    rev {snapshot.revision} · {formatDateTime(snapshot.createdAt)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      icon={
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            'transition-transform duration-move-state ease-out-soft',
                            expanded && 'rotate-180',
                          )}
                        />
                      }
                      onClick={() => setExpandedId(expanded ? null : snapshot.id)}
                      size="sm"
                      tone="ghost"
                    >
                      {expanded ? '收起' : '查看'}
                    </Button>
                    <Button onClick={() => onRequestRestore(snapshot)} size="sm" tone="outline">
                      恢复
                    </Button>
                  </div>
                </div>
                <p className="mt-1 truncate text-label font-medium text-ink">{snapshot.title}</p>
                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-move-state ease-out-soft',
                    expanded ? 'mt-2 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <pre
                      className="
                        max-h-48 overflow-auto rounded-control border border-line bg-surface p-2.5
                        font-mono text-micro/relaxed whitespace-pre-wrap text-ink-muted
                      "
                    >
                      {snapshot.content}
                    </pre>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export interface AttributesDrawerProps {
  categories: Array<CategoryAdmin>;
  editor: Editor;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  tags: Array<TagAdmin>;
}

/** 文章属性侧抽屉（默认收起）：承载发布/下架、主站预览、封面、分类、多选 Combobox 标签、版本快照与删除 */
export const AttributesDrawer = ({
  categories,
  editor,
  onOpenChange,
  open,
  tags,
}: AttributesDrawerProps) => {
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const confirmDialog = useDialog<PendingConfirm>();

  const draft = editor.draft;
  if (!draft) return null;

  const { article } = editor;
  const confirmCopy = confirmDialog.data ? CONFIRM_COPY[confirmDialog.data.kind] : null;
  const tagOptions = tags.map((tag) => tag.name);

  const runConfirm = () => {
    const pending = confirmDialog.data;
    confirmDialog.dismiss();
    if (!pending) return;
    if (pending.kind === 'publish') void editor.publish();
    if (pending.kind === 'unpublish') void editor.unpublish();
    if (pending.kind === 'restore') void editor.restoreVersion(pending.snapshot);
    if (pending.kind === 'delete') {
      const removeAndReturn = async () => {
        if (await editor.removeArticle()) {
          onOpenChange(false);
          void navigate({ to: '/articles' });
        }
      };
      void removeAndReturn();
    }
  };

  return (
    <>
      <AppDrawer
        footer={
          article ? (
            <Button
              className="w-full"
              disabled={!editor.canPublish}
              icon={article.published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              onClick={() =>
                confirmDialog.open({
                  kind: article.published ? 'unpublish' : 'publish',
                })
              }
              size="lg"
              tone={article.published ? 'outline' : 'primary'}
            >
              {article.published ? '从主站下架' : '发布到主站'}
            </Button>
          ) : undefined
        }
        onOpenChange={onOpenChange}
        open={open}
        side={isDesktop ? 'right' : 'bottom'}
        title="文章属性"
      >
        <div className="grid gap-6">
          {article ? (
            <div className="grid gap-2 rounded-control bg-surface-subtle p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <PublishBadge published={article.published} />
                <MetaLine>
                  <span>rev {article.revision}</span>
                  <span>{article.wordCount} 字</span>
                </MetaLine>
              </div>
              <MetaLine>
                <span className="truncate">/{slugFromTo(article.to)}</span>
                <span>{formatDateTime(article.editedAt)}</span>
              </MetaLine>
            </div>
          ) : (
            <p className="rounded-control bg-local-surface px-3.5 py-2.5 text-caption text-local-ink">
              输入正文或标题后自动创建草稿并生成文章路径
            </p>
          )}

          {/* 封面 */}
          <FieldSection label="封面">
            {draft.cover ? (
              <div className="overflow-hidden rounded-control bg-surface-muted shadow-ambient">
                <AssetImage
                  alt="封面预览"
                  className="aspect-video w-full object-cover"
                  src={draft.cover}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                icon={<ImagePlus aria-hidden />}
                onClick={() => setCoverPickerOpen(true)}
                size="sm"
                tone="outline"
              >
                {draft.cover ? '更换封面' : '选择封面'}
              </Button>
              {draft.cover ? (
                <IconButton
                  label="移除封面"
                  onClick={() => editor.updateDraft({ cover: '', coverAssetId: null })}
                  size="sm"
                  tone="ghost"
                >
                  <X aria-hidden />
                </IconButton>
              ) : null}
            </div>
            <input
              aria-label="封面外部 URL"
              className={cn(controlClass, 'font-mono text-caption')}
              onChange={(event) =>
                editor.updateDraft({ cover: event.target.value, coverAssetId: null })
              }
              placeholder="或粘贴外部封面 URL"
              value={draft.cover}
            />
          </FieldSection>

          <TextField
            description="图片无法显示时的替代文字"
            label="封面替代文字"
            onChange={(alt) => editor.updateDraft({ alt })}
            value={draft.alt}
          />

          {/* 分类 */}
          <FieldSection label="分类">
            <div className="flex flex-wrap gap-1.5">
              <button
                aria-pressed={draft.categoryId === null}
                className={cn(
                  `
                    h-9 press rounded-pill border px-3.5 text-caption font-medium transition-colors
                    duration-feedback ease-out-soft
                  `,
                  draft.categoryId === null
                    ? 'border-accent-line bg-accent-selected text-accent-solid-hover'
                    : `
                      border-line bg-surface text-ink-muted
                      mouse:hover:border-accent-line mouse:hover:bg-accent-wash
                    `,
                )}
                onClick={() => editor.updateDraft({ category: null, categoryId: null })}
                type="button"
              >
                未分类
              </button>
              {categories.map((category) => {
                const selected = draft.categoryId === category.id;
                return (
                  <button
                    aria-pressed={selected}
                    className={cn(
                      `
                        h-9 press rounded-pill border px-3.5 text-caption font-medium
                        transition-colors duration-feedback ease-out-soft
                      `,
                      selected
                        ? 'border-accent-line bg-accent-selected text-accent-solid-hover'
                        : `
                          border-line bg-surface text-ink-muted
                          mouse:hover:border-accent-line mouse:hover:bg-accent-wash
                        `,
                    )}
                    key={category.id}
                    onClick={() =>
                      editor.updateDraft({ category: category.name, categoryId: category.id })
                    }
                    type="button"
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>
          </FieldSection>

          {/* 标签：Base UI 多选 Combobox */}
          <MultiCombobox
            label="标签"
            onChange={(nextTags) => editor.updateDraft({ tags: nextTags })}
            options={tagOptions}
            placeholder="搜索或回车新建标签…"
            value={draft.tags}
          />

          {/* 主站预览 */}
          {article ? (
            <div className="grid gap-2 border-t border-line-subtle pt-5">
              <Button
                disabled={!editor.canPublish}
                icon={<ExternalLink aria-hidden />}
                onClick={() => {
                  void (async () => {
                    const url = await editor.requestPreview();
                    if (url) window.open(url, '_blank', 'noopener,noreferrer');
                  })();
                }}
                tone="outline"
              >
                打开主站预览
              </Button>
            </div>
          ) : null}

          {/* 版本快照 */}
          {article ? (
            <div className="border-t border-line-subtle pt-5">
              <VersionHistory
                editor={editor}
                onRequestRestore={(snapshot) => confirmDialog.open({ kind: 'restore', snapshot })}
              />
            </div>
          ) : null}

          {/* 删除文章 */}
          {article ? (
            <div className="border-t border-line-subtle pt-5">
              <Button
                className="
                  w-full text-danger-ink
                  mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
                "
                icon={<Trash2 aria-hidden />}
                onClick={() => confirmDialog.open({ kind: 'delete' })}
                tone="ghost"
              >
                删除这篇文章
              </Button>
            </div>
          ) : null}
        </div>
      </AppDrawer>

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(asset) => {
          editor.updateDraft({ cover: asset.deliveryUrl, coverAssetId: asset.id });
          setCoverPickerOpen(false);
        }}
        open={coverPickerOpen}
        title="选择文章封面"
      />

      <ConfirmDialog
        confirmLabel={confirmCopy?.confirmLabel ?? '确认'}
        description={confirmCopy?.description}
        onConfirm={runConfirm}
        onExited={confirmDialog.clear}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) confirmDialog.dismiss();
        }}
        open={confirmDialog.isOpen}
        title={confirmCopy?.title ?? ''}
        tone={confirmCopy?.tone ?? 'destructive'}
      />
    </>
  );
};
