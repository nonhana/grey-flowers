import { Link } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronDown,
  FileText,
  FolderTree,
  Images,
  Link2,
  MessagesSquare,
  Music2,
  Package,
  Send,
  Sparkles,
  Tags,
  Users,
} from 'lucide-react';
import { useState } from 'react';

import { cn, tv } from '@/lib/tv';
import type { FileRouteTypes } from '@/routeTree.gen';
import { Hint } from '@/ui/primitives/tooltip';

export interface NavItem {
  exact?: boolean;
  icon: LucideIcon;
  keywords: string;
  label: string;
  path: FileRouteTypes['to'];
}

export interface NavSection {
  collapsible?: boolean;
  items: ReadonlyArray<NavItem>;
  title: string;
}

export const NAV_SECTIONS: ReadonlyArray<NavSection> = [
  {
    title: '创作',
    items: [
      {
        exact: true,
        icon: Sparkles,
        keywords: '书桌 首页 desk home overview',
        label: '书桌',
        path: '/',
      },
      { icon: FileText, keywords: '文章 列表 草稿 articles', label: '文章', path: '/articles' },
      { icon: Send, keywords: '动态 随手记 activities', label: '动态', path: '/activities' },
    ],
  },
  {
    title: '素材与互动',
    items: [
      { icon: Music2, keywords: '音乐库 歌曲 音频 music', label: '音乐库', path: '/music' },
      { icon: Images, keywords: '资产库 图片 文件 assets', label: '资产库', path: '/assets' },
      { icon: MessagesSquare, keywords: '评论 留言 comments', label: '评论', path: '/comments' },
    ],
  },
  {
    collapsible: true,
    title: '花园整理',
    items: [
      {
        icon: FolderTree,
        keywords: '分类 categories taxonomy',
        label: '分类',
        path: '/categories',
      },
      { icon: Tags, keywords: '标签 tags taxonomy', label: '标签', path: '/tags' },
      { icon: Link2, keywords: '友链 朋友 friends', label: '友链', path: '/friends' },
      { icon: Package, keywords: '作品 项目 works', label: '作品', path: '/works' },
      { icon: Users, keywords: '用户 账号 users', label: '用户', path: '/users' },
    ],
  },
];

export const navRowClass = `
  press relative flex h-11 items-center gap-3 rounded-control px-3 text-label font-medium
  text-ink-muted transition-colors duration-feedback ease-out-soft select-none
  mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
  data-[status=active]:bg-accent-selected data-[status=active]:font-semibold
  data-[status=active]:text-accent-solid-hover
  [&_svg]:size-5 [&_svg]:shrink-0
`;

const NavRow = ({ collapsed, item }: { collapsed: boolean; item: NavItem }) => (
  <Hint disabled={!collapsed} label={item.label} side="right">
    <Link
      activeOptions={{ exact: item.exact === true, includeSearch: false }}
      aria-label={collapsed ? item.label : undefined}
      className={cn(navRowClass, collapsed && 'justify-center px-0')}
      to={item.path}
    >
      <item.icon aria-hidden />
      {collapsed ? null : (
        <span className="truncate transition-opacity delay-rail-label duration-rail-label ease-out-soft">
          {item.label}
        </span>
      )}
    </Link>
  </Hint>
);

const rail = tv({
  base: `
    hidden flex-col bg-ground p-3 transition-[width,box-shadow,border-color] duration-move-state
    ease-out-soft vt-rail
    md:absolute md:inset-y-0 md:left-0 md:z-30 md:flex
  `,
  variants: {
    collapsed: {
      true: 'w-18',
      false: `
        w-55
        max-xl:border-r max-xl:border-line-subtle max-xl:shadow-float
      `,
    },
  },
});

export const ConsoleRail = ({ collapsed }: { collapsed: boolean }) => {
  const [gardenExpanded, setGardenExpanded] = useState(true);

  return (
    <aside aria-label="主导航" className={rail({ collapsed })}>
      <nav className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto mask-fade-y pb-6">
        {NAV_SECTIONS.map((section, sectionIndex) => {
          const isOpen = collapsed || !section.collapsible || gardenExpanded;

          return (
            <div className="grid gap-1" key={section.title}>
              {collapsed ? (
                sectionIndex > 0 ? (
                  <span aria-hidden className="mx-auto my-0.5 h-px w-6 bg-line" />
                ) : null
              ) : section.collapsible ? (
                <button
                  aria-expanded={gardenExpanded}
                  className="
                    flex items-center justify-between rounded-control px-3 py-1 text-micro
                    font-medium text-ink-subtle transition-colors duration-feedback
                    mouse:hover:text-ink-muted
                  "
                  onClick={() => setGardenExpanded((open) => !open)}
                  type="button"
                >
                  <span>{section.title}</span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      'size-3.5 transition-transform duration-move-state ease-out-soft',
                      !gardenExpanded && '-rotate-90',
                    )}
                  />
                </button>
              ) : (
                <p className="px-3 py-1 text-micro font-medium text-ink-subtle">{section.title}</p>
              )}

              <div
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-move-state ease-out-soft',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="grid gap-0.5 overflow-hidden">
                  {section.items.map((item) => (
                    <NavRow collapsed={collapsed} item={item} key={item.path} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
};
