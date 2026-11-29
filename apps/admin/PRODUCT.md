# Product — Grey Flowers Admin

## Register

product

Grey Flowers Admin is the personal writing desk and garden studio behind `apps/main`. The public site is a quiet garden people come to read; this is the morning-light desk behind it, judged by how little friction stands between a thought and a published piece.

## Users

One person: the site owner, acting as sole author and operator. There is no team, no multi-tenant role matrix, no onboarding funnel, and no vanity dashboard.

She is a developer and writer. She reads Markdown and MDC fluently, expects keyboard shortcuts (`⌘K`, `⌘S`, `⌘+Enter`, `/`) to work cleanly, and trusts the UI only when every state badge tells the exact truth.

She writes from whatever device is in reach — at a desktop with two hands, or on a phone in transit to capture a quick note, upload a photo, tweak a draft, or publish a finished post. Mobile is a first-class writing surface with thumb-friendly controls, bottom drawers, and a soft-keyboard formatting bar.

## Product Purpose

Move writing, fleeting notes, and media from thought to the garden with near-zero friction:

- **Personal Desk (`/`)**: open cold and immediately capture a quick activity note (auto-saved locally in IndexedDB, expandable attachments on demand, one-click promote to an article draft), jump straight back into recent drafts, or glance at lightweight pending care pills.
- **Zero-friction Article Workbench (`/articles/new`, `/articles/$articleId`)**: clicking「写文章」lands straight on a clean sheet of paper with lazy draft creation (leaving untouched creates zero empty drafts). Inline title and description stay cleanly separated from raw Markdown/MDC `Article.content`, with Tiptap v3 WYSIWYG editing, lossless `remark-mdc` round-tripping, live TOC, reading-appearance controls, a collapsible attributes drawer, and an instant source-mode safety net.
- **Uninterrupted Companion Player**: playing music from the library, an activity, or an embedded article card stays alive across every route, collapsing into a quiet floating pill inside full-bleed writing pages.
- **Calm Library & Garden Care**: manage music, zero-ref-guarded assets, comments, categories, tags, friends, works, and users in one consistent morning-light material system.

## Brand Personality

Reflective, calm, luminous, and trustworthy — Campanula「清晨的创作书桌」:

- **Light-only clarity**: morning-mint ground (`#F5FCF9`) paired with floating paper-white surfaces (`#FFFFFF`) and dark forest/slate inks.
- **One color, one meaning**: mint for primary actions and published state, peach for local drafts and items awaiting care, amber for conflicts and warnings, red for irreversible deletion.
- **Concise zh-Hans copy**: direct labels without lecturing, monospace `tabular-nums` for metadata, and busy buttons that preserve width and label.

## Anti-references

- Enterprise dashboards filled with charts and vanity counters for a one-person garden.
- Pre-creation modal walls or mandatory metadata forms before writing the first sentence.
- Heavy dark-mode neon themes or glassmorphic clutter.
- Lossy rich-text editors that rewrite or strip MDC directives.

## Accessibility & Inclusion

WCAG AA contrast across the pure light palette, full keyboard navigation powered by `@base-ui/react`, visible focus rings on every interactive target, 40–44px primary touch targets, and centralized `prefers-reduced-motion` handling in `src/styles/primitives.css`.
