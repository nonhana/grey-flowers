import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

export interface TocHeading {
  id: string;
  level: 1 | 2 | 3;
  pos: number;
  text: string;
}

/** 从 ProseMirror 文档树提取 H1–H3 大纲（忽略代码块、rawMdc 与空标题） */
export const extractTocFromDoc = (doc: ProseMirrorNode): Array<TocHeading> => {
  const headings: Array<TocHeading> = [];

  doc.descendants((node, pos) => {
    if (node.type.name === 'codeBlock' || node.type.name === 'rawMdc') {
      return false;
    }
    if (node.type.name === 'heading') {
      const level = Number(node.attrs.level);
      if (level === 1 || level === 2 || level === 3) {
        const text = node.textContent.trim();
        if (text.length > 0) {
          headings.push({
            id: `toc-${pos}-${headings.length}`,
            level,
            pos,
            text,
          });
        }
      }
      return false;
    }
    return true;
  });

  return headings;
};
