import { mergeAttributes, Node } from '@tiptap/core';
import type { ReactNodeViewProps } from '@tiptap/react';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { Maximize2, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/tv';
import type { ImageViewerState } from '@/ui/editor/image-viewer-dialog';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { ProgressBar } from '@/ui/primitives/progress';
import { Badge } from '@/ui/primitives/surface';

export interface ManagedImageOptions {
  onPreview?: (viewer: ImageViewerState) => void;
}

const ManagedImageView = ({
  deleteNode,
  extension,
  node,
  selected,
  updateAttributes,
}: ReactNodeViewProps) => {
  const src = typeof node.attrs.src === 'string' ? node.attrs.src : '';
  const alt = typeof node.attrs.alt === 'string' ? node.attrs.alt : '';
  const assetId = typeof node.attrs.assetId === 'number' ? node.attrs.assetId : null;
  const uploading = node.attrs.uploading === true;
  const uploadProgress =
    typeof node.attrs.uploadProgress === 'number' ? node.attrs.uploadProgress : null;

  const [altDraft, setAltDraft] = useState(alt);
  const [prevAlt, setPrevAlt] = useState(alt);
  if (prevAlt !== alt) {
    setPrevAlt(alt);
    setAltDraft(alt);
  }

  const options = extension.options as ManagedImageOptions;

  const commitAlt = () => {
    const trimmed = altDraft.trim();
    if (trimmed !== alt) {
      updateAttributes({ alt: trimmed });
    }
  };

  if (uploading) {
    return (
      <NodeViewWrapper className="my-5" data-type="managed-image">
        <div
          className="
            grid gap-3 rounded-panel border border-local-line bg-local-surface p-4 shadow-ambient
          "
          contentEditable={false}
        >
          {src ? (
            <img
              alt={alt || '上传中'}
              className="mx-auto max-h-60 rounded-control object-contain opacity-65"
              src={src}
            />
          ) : null}
          <ProgressBar label="正在上传图片" tone="local" value={uploadProgress} />
        </div>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className="my-5" data-type="managed-image">
      <figure
        className={cn(
          `
            group relative overflow-hidden rounded-panel border bg-surface-subtle p-2
            transition-[border-color,box-shadow] duration-feedback ease-out-soft
          `,
          selected ? 'border-accent-focus shadow-field-focus' : 'border-line',
        )}
        contentEditable={false}
      >
        <div className="relative overflow-hidden rounded-control bg-surface">
          <AssetImage
            alt={alt}
            className="mx-auto max-h-120 w-auto rounded-control object-contain"
            src={src}
          />
          <div
            className={cn(
              `
                absolute top-2 right-2 flex items-center gap-1 rounded-pill border
                border-line-subtle bg-surface/95 p-1 shadow-float backdrop-blur-sm
                transition-opacity duration-feedback ease-out-soft
              `,
              selected
                ? 'opacity-100'
                : `
                  opacity-0
                  group-focus-within:opacity-100
                  mouse:group-hover:opacity-100
                `,
            )}
          >
            {options.onPreview ? (
              <IconButton
                label="查看大图"
                onClick={() => options.onPreview?.({ alt, assetId, src })}
                size="sm"
                tone="ghost"
              >
                <Maximize2 aria-hidden />
              </IconButton>
            ) : null}
            <IconButton label="删除图片" onClick={deleteNode} size="sm" tone="ghost">
              <Trash2 aria-hidden className="text-danger-ink" />
            </IconButton>
          </div>
        </div>

        <figcaption className="mt-2 flex items-center gap-2 px-1">
          <input
            aria-label="图片说明文字"
            className="
              min-w-0 flex-1 rounded-badge bg-transparent px-1.5 py-0.5 text-caption text-ink-muted
              outline-none
              placeholder:text-ink-subtle
              focus:bg-surface focus:text-ink
            "
            onBlur={commitAlt}
            onChange={(event) => setAltDraft(event.target.value)}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Enter') {
                event.preventDefault();
                commitAlt();
              }
            }}
            onMouseDown={(event) => event.stopPropagation()}
            placeholder="添加图片说明（alt）…"
            type="text"
            value={altDraft}
          />
          {assetId !== null ? <Badge tone="accent">#{assetId}</Badge> : null}
        </figcaption>
      </figure>
    </NodeViewWrapper>
  );
};

export const ManagedImage = Node.create<ManagedImageOptions>({
  atom: true,
  draggable: true,
  group: 'block',
  name: 'managedImage',
  selectable: true,

  addOptions() {
    return {
      onPreview: undefined,
    };
  },

  addAttributes() {
    return {
      alt: { default: '' },
      assetId: { default: null },
      extraAttrs: { default: null },
      src: { default: '' },
      title: { default: null },
      uploading: { default: false },
      uploadProgress: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-type="managed-image"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['figure', mergeAttributes(HTMLAttributes, { 'data-type': 'managed-image' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ManagedImageView);
  },
});
