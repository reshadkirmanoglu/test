# Bilora — Design System (`DESIGN.md`)

> Mode: **Operate** (Educational SaaS, Assessment Studio, Dashboards & Analytics)
> Visual Direction: **Lingora-inspired Airy Sky-Blue & Crisp Frosted Cards** (Light + Dark parity)

## 1. Color Palette & Semantic Tokens

- **Light Canvas:** `#F3F7FD` -> `#EEF4FC` soft sky-blue tint (`#FFFFFF` cards, `#E6EFFA` hairline borders)
- **Dark Canvas:** `#0D1526` deep navy (`#111B2E` / `#141F36` cards, `rgba(148,184,238,0.14)` borders)
- **Primary Brand Action:** `#1677FF` / `#155EEF` (hover `#0D65E8` / `#1249C4`), dark accent `#60A9FF`
- **Immersive Semantic Performance (`src/lib/semanticColors.ts`):**
  - **Good (`>= 75%`):** Emerald (`#10B981`, soft emerald/teal gradient card & pill badge)
  - **Medium (`50–74%`):** Amber/Orange (`#F59E0B`, soft amber/orange gradient card & pill badge)
  - **Poor (`< 50%`):** Rose/Red (`#F43F5E`, soft rose/red gradient card & pill badge)
- **Role Pastel Surfaces:** Teacher = Sky Blue, Student = Emerald, Admin = Warm Amber

## 2. Typography & Numerals

- **Primary Font:** `Plus Jakarta Sans` (fallback: system-ui sans)
- **Tabular Numerals:** `tabular-nums` on all tables, scores, timers, counters, and KPI rings
- **Icons:** Lucide icons only (`stroke-width: 1.65`) — zero emojis in product UI

## 3. Motion & Interaction Physics (`emil-design-eng`)

- **Custom Curves (`src/index.css`):**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (entrances, popovers, buttons, card hover)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (on-screen layout morphs)
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (sidebars, sheets)
- **No `transition-all`:** Always specify exact composited/paint properties (`transform`, `opacity`, `background-color`, `border-color`, `box-shadow`, `color`).
- **Tactile Press Feedback:** Interactive buttons press to `scale(0.975)` on `:active` (except `.omr-bubble-btn` which locks geometry at `19px`).
- **Popovers & Modals:** Never animate from `scale(0)`. Popovers (`UiSelect`, `MultiSelectDropdown`, `Navbar` menus) enter via `animate-popover` (`scale(0.96)` -> `1`, `160ms var(--ease-out)`) with trigger-aware `transform-origin`. Modals stay centered (`animate-fadeIn`, `200ms var(--ease-out)`).
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` disables all non-essential animations.

## 4. Browser Surfaces & Accessibility (`impeccable`)

- Branded `caret-color`, accessible light/dark `::selection`, themed scrollbars, `text-underline-offset: 3px`, and consistent `:focus-visible` outlines.
- Portaled dropdowns (`createPortal(..., document.body)` + `position: fixed` + `z-index: 9999`) prevent clipping inside cards or modals.
- Clean unified `divide-y` card layouts over nested cards; no decorative neon glows or one-sided accent bars.
