---
version: alpha
name: nicholaswilde.io
description: Warm digital garden and engineering workshop portfolio styled with Catppuccin Mocha (default) and Latte (light).
colors:
  base: "#1e1e2e"
  mantle: "#181825"
  surface0: "#313244"
  surface1: "#45475a"
  text: "#cdd6f4"
  text-sub: "#a6adc8"
  accent: "#89b4fa"
  accent-mauve: "#cba6f7"
  accent-alt: "#94e2d5"
  border: "#313244"
  latte-base: "#eff1f5"
  latte-mantle: "#e6e9ef"
  latte-surface0: "#ccd0da"
  latte-surface1: "#bcc0cc"
  latte-text: "#4c4f69"
  latte-text-sub: "#6c6f85"
  latte-accent: "#1e66f5"
  latte-accent-mauve: "#8839ef"
  latte-accent-alt: "#179299"
  latte-border: "#ccd0da"
typography:
  h1:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.025em
  h2:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: -0.015em
  body-md:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.65
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
components:
  card:
    backgroundColor: "{colors.mantle}"
    borderColor: "{colors.border}"
    borderRadius: "{rounded.lg}"
    textColor: "{colors.text}"
  pill:
    backgroundColor: "{colors.surface0}"
    textColor: "{colors.text-sub}"
    borderRadius: "{rounded.full}"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.base}"
    borderRadius: "{rounded.md}"
---

## Overview
Personal digital garden, engineering portfolio, and workshop showcase combining a persistent left navigation sidebar with a focused reading column, curated topic shelves, photo strips, and open-source project cards.

## Colors
Catppuccin Mocha is the default dark palette (`data-theme="mocha"`). Catppuccin Latte provides an accessible light mode (`data-theme="latte"`) persisted via `localStorage`. All primary text pairs (`text` / `base`, `text-sub` / `base`, `accent` / `base`) meet WCAG AA contrast requirements.

## Typography
Clean system sans-serif stack keeps zero-JS load speed instant and crisp across platforms. Monospace is used sparingly for year tags, star counts, item counts, and inline code snippets.

## Layout
Desktop uses a two-column shell: a sticky `260px` sidebar on the left and a centered `max-w-4xl` (`896px`) scrollable main column. Viewports below `1024px` (`lg`) collapse into a single column with a sticky compact mobile header.

## Elevation & Depth
Flat surface layering using `base` canvas, `mantle` cards, `surface0` pills/hover wells, and crisp `1px` `border` rules. No heavy drop shadows.

## Shapes
Consistent rounded rectangles (`14px` cards, `10px` thumbnails/buttons, `6px` small badges) and full pills for topic filters and skills.

## Components
- `Sidebar`: Persistent brand wordmark, tagline, primary nav, external links, and Mocha/Latte toggle.
- `MobileHeader`: Compact top bar with theme toggle and collapsible menu.
- `Timeline`: Compact year-range rows with vertical guide accent.
- `FeaturedSpotlight`: Highlighted latest card, 3-card featured row, and dated notes list.
- `ShelfCard`: Curated topic shelf with item count badge and sample entries.
- `PhotoStrip`: Horizontal photo preview linking to `/photos`.
- `ProjectCard` / `ProjectArchive`: Open-source cards with year, GitHub star count, and compact action links plus category/shelf filtering.
- `Footer`: Compact utility links and `© 2021-2027 Nicholas Wilde`.

## Do's and Don'ts
- Do reference Tailwind semantic utilities backed by CSS custom properties (`bg-canvas`, `bg-mantle`, `text-fg`, `text-sub`, `text-accent`, `border-edge`).
- Do keep interactive JS minimal (theme toggle, mobile nav drawer, archive filter).
- Don't hardcode ad-hoc hex colors in components when a token exists.
- Don't ship unnecessary web fonts or heavy client-side frameworks.
