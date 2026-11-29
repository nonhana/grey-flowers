import { tv } from '@/lib/tv';
import type { TocHeading } from '@/ui/editor/toc';

const tocItem = tv({
  base: `
    press truncate rounded-control py-1.5 pr-2.5 text-left text-caption transition-colors
    duration-feedback ease-out-soft
    mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
  `,
  variants: {
    level: {
      1: 'pl-2.5 font-medium text-ink',
      2: 'pl-5 text-ink-secondary',
      3: 'pl-7.5 text-ink-muted',
    },
  },
});

export const TocSidebar = ({
  headings,
  onSelect,
}: {
  headings: ReadonlyArray<TocHeading>;
  onSelect: (heading: TocHeading) => void;
}) => (
  <aside
    aria-label="文章大纲"
    className="
      hidden w-55 flex-col border-r border-line-subtle bg-ground px-3 py-6
      max-xl:shadow-float
      lg:absolute lg:inset-y-0 lg:left-0 lg:z-10 lg:flex
    "
  >
    <p className="mb-2.5 shrink-0 px-2.5 text-micro font-medium text-ink-subtle">大纲</p>
    {headings.length === 0 ? (
      <p className="px-2.5 text-caption text-ink-subtle">添加标题后自动生成大纲</p>
    ) : (
      <nav
        aria-label="章节跳转"
        className="
          grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto overscroll-contain mask-fade-y
        "
      >
        {headings.map((heading) => (
          <button
            className={tocItem({ level: heading.level })}
            key={heading.id}
            onClick={() => onSelect(heading)}
            type="button"
          >
            {heading.text}
          </button>
        ))}
      </nav>
    )}
  </aside>
);
