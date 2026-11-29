# Design System: Grey Flowers Admin

## Creative North Star —「清晨的创作书桌」

`apps/admin` 采用 Campanula「清晨的风铃草」纯浅色设计语言，服务于唯一的站主创作者。它只有两种材质层次：

- **晨光底（`ground` `#F5FCF9`）**：承托全局画布、顶栏、侧边栏、分段控件轨道与大纲背景，不靠硬边框切割。
- **纸白浮起面板（`surface` `#FFFFFF`）**：以极轻环境阴影（`shadow-ambient`）从晨光底轻轻浮起，承载随手记卡片、列表 `RowStack`、弹窗抽屉与写作台居中稿纸。

## Four Hard Laws

1. **纯浅色（Light-Only）**：`<meta name="color-scheme" content="only light">` 与 `:root { color-scheme: only light; }` 锁死纯浅色。不提供深色模式切换，不引入主题脚本。
2. **一色一职（One Job per Color）**：
   - **薄荷（`accent-*`）**：全局唯一主色、选中态、焦点环、已发布状态、写作台主站预览。
   - **蜜桃（`local-*`）**：本机/暂存/待照料状态（本地未发草稿恢复条、离线暂存、待清理资产、缺元数据音乐）。
   - **琥珀（`warn-*`）**：需要注意的冲突或权限变更警告（409 冲突、用户角色变更）。
   - **绯红（`danger-*`）**：删除与不可逆破坏操作。
   - **珊瑚（`heart`）**：极小面积点缀，不作大面积背景。
3. **柔和表面配深墨（Dark Ink on Pastel）**：不用纯黑实心按钮，也不在粉嫩薄荷/蜜桃底上放白字；实心主钮采用森林深墨薄荷（`accent-solid` + `ink-on-solid`）。
4. **三档真实字重（400 / 500 / 600）**：全站自托管 Variable 字体（`@fontsource-variable/noto-sans`、`@fontsource-variable/noto-sans-sc`、`@fontsource-variable/jetbrains-mono`），禁用 `font-synthesis: none`，全部数字与元信息采用 `tabular-nums`。

## Three-Tier Token Architecture & Hard Gates

| Tier   | 文件                          | 职责                                                                                                                                                                                                                                                    |
| ------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `src/styles/primitives.css`   | 全仓唯一允许出现裸色值、阴影、毫秒时长与贝塞尔曲线的文件（`--cp-*`），含集中式 `@media (prefers-reduced-motion: reduce)` 降级                                                                                                                           |
| Tier 2 | `src/styles/theme.css`        | Tailwind CSS v4 `@theme` 清空默认命名空间（`--color-*: initial` 等），仅暴露语义 Token 与 `@utility`（`duration-*`、`press`、`pill-hit`、`field-auto`、`bone`、`revealing`、`now-bar`、`spin-loop`、`mask-fade-y`、`vt-*`）及原生 View Transitions 规则 |
| Tier 3 | `src/styles/editor-prose.css` | 写作台 `.gf-prose` / `.gf-prose-compact` 纸面排版与语义化语法高亮，消费 `--paper-width` / `--paper-font-size` / `--paper-line-height`                                                                                                                   |

三重硬门禁共同拦截非语义样式泄漏：

1. `theme.css` 清空 Tailwind 默认色板、字号、圆角、阴影、曲线与动画命名空间。
2. `lint/react.mts` 同时启用 `better-tailwindcss/no-unknown-classes` 与 `better-tailwindcss/no-restricted-classes`（禁止 arbitrary 色值/字号/圆角/阴影/时长、数字 `duration-*` 与组件内 `motion-reduce:`）。
3. `src/styles/design-tokens.test.ts` 静态扫描 `apps/admin/src/**/*.{ts,tsx,css}`（排除 `primitives.css`），拦截任何裸 hex/rgb/oklch 色值、裸毫秒时长与裸 `cubic-bezier(`。

## Primitives & Modern CSS

- **交互原语**：全部收口于 `src/ui/primitives/`，基于 `@base-ui/react`（`Dialog`、`AlertDialog`、`Drawer`、`Popover`、`Menu`、`Tooltip`、`Toolbar`、`Slider`、`Progress`、`Select`、`Combobox`、`Toast`、`Field`、`Form`）。
- **零 JS 动效库**：不使用 `motion/react` 或外部动画库；状态过渡由 Base UI `data-starting-style` / `data-ending-style`、CSS Grid `0fr → 1fr`、`:has(:focus-within)`、`interpolate-size: allow-keywords`、`field-sizing: content` 与 TanStack Router 原生 `defaultViewTransition: true` 驱动。
- **全站字体与离线缓存**：Workbox `manifestTransforms` 仅预缓存 Latin/Mono 核心 `.woff2`，CJK 分片走 `CacheFirst` 运行时按需缓存。

## Authoring Workbench

- **首页个人书桌（`/`）**：移除全部统计图表，首屏直接呈现可落笔的 `<ActivityCaptureCard />`（复用 Tiptap 受限 preset、IDB 自动暂存 `gf.activity-draft.new`、`⌘+Enter` 发布、一键转为文章草稿）、「继续写作」最近草稿列表与「花园轻脉搏」（仅消费 `GET /overview`）。
- **文章写作台（`/articles/new` & `/articles/$articleId`）**：点「写文章」直接落纸懒创建（未输入离开零请求）；居中浮起纸白稿纸顶部内联编辑 `Article.title` 与 `Article.description`（绝不污染 `Article.content`）；正文采用 Tiptap v3 + `remark-mdc` 无损双向编解码器，支持托管图 `{asset-id=N}`、音乐播放器卡片试听、`RawMdcNode` 未知 MDC 原样保真、`/` Slash 菜单、Bubble 工具栏、左栏实时 TOC、排版调节 Popover、默认收起的右侧属性抽屉以及可随时切换的源码 `<textarea>` 模式。
