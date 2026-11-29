import { mergeAttributes, Node } from '@tiptap/core';
import type { ReactNodeViewProps } from '@tiptap/react';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { Code2, Trash2 } from 'lucide-react';

import { cn } from '@/lib/tv';
import { IconButton } from '@/ui/primitives/button';
import { Badge } from '@/ui/primitives/surface';

const RawMdcView = ({ deleteNode, node, selected, updateAttributes }: ReactNodeViewProps) => {
  const raw = typeof node.attrs.raw === 'string' ? node.attrs.raw : '';
  const label = typeof node.attrs.label === 'string' && node.attrs.label ? node.attrs.label : 'MDC';

  return (
    <NodeViewWrapper className="my-5" data-type="raw-mdc">
      <div
        className={cn(
          `
            grid gap-2.5 rounded-panel border bg-accent-wash/35 p-3.5
            transition-[border-color,box-shadow] duration-feedback ease-out-soft
          `,
          selected ? 'border-accent-focus shadow-field-focus' : 'border-accent-line',
        )}
        contentEditable={false}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 aria-hidden className="size-4 text-accent-text" />
            <Badge tone="accent">{label}</Badge>
            <span className="text-micro text-ink-muted">MDC 原样保真</span>
          </div>
          <IconButton label="删除 MDC 块" onClick={deleteNode} size="sm" tone="ghost">
            <Trash2 aria-hidden className="text-danger-ink" />
          </IconButton>
        </div>
        <textarea
          aria-label={`${label} MDC 源码`}
          className="
            field-auto min-h-16 w-full resize-none rounded-control border border-line bg-surface
            px-3 py-2 font-mono text-caption/relaxed text-ink outline-none
            focus:border-accent-focus focus:shadow-field-focus
          "
          onChange={(event) => updateAttributes({ raw: event.target.value })}
          onKeyDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          rows={Math.max(2, raw.split('\n').length)}
          spellCheck={false}
          value={raw}
        />
      </div>
    </NodeViewWrapper>
  );
};

export const RawMdcNode = Node.create({
  atom: true,
  draggable: true,
  group: 'block',
  name: 'rawMdc',
  selectable: true,

  addAttributes() {
    return {
      label: { default: 'MDC' },
      raw: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="raw-mdc"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'raw-mdc' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(RawMdcView);
  },
});
