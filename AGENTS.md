# VyOS Local UI — Repository & UI Design System Guide

This file is the single source of truth for contributors and AI agents working in `vyos-local-ui`. All UI changes MUST follow the Penpot design specification (`VyOS Local UI Component.penpot`) synchronized into `src/index.css` and `src/components/vyos/`.

## 1. Tech Stack & Commands

- **Stack**: React 19, Vite 8, TypeScript, Tailwind CSS v4, `@unrealshadow/ui-kit`, TanStack Router & Query, `@xyflow/react`, `lucide-react`, `react-i18next`
- **Build & Typecheck**: `npm run build` (`tsc --noEmit && vite build`)
- **Dev Server**: `npm run dev -- --host 127.0.0.1 --port 5173`
- **GraphQL Codegen**: `npm run codegen`

## 2. Design Tokens (`src/index.css`)

Do not invent ad-hoc brand colors, shadows, or animation curves. Use these tokens (or matching Tailwind classes documented below):

- **Typography**:
  - Headings: `font-heading` (`Archivo` + CJK fallbacks)
  - Body / UI / Tables / Buttons: `font-sans` (`Work Sans` + CJK fallbacks)
- **Neutrals**:
  - Black: `#202027` (`--vyos-black`)
  - Grey Dark: `#303237` (`--vyos-grey-dark`)
  - Grey Hard: `#454852` (`--vyos-grey-hard`)
  - Grey: `#676d7c` (`--vyos-grey`)
  - Grey Medium: `#a3aeb3` (`--vyos-grey-medium`)
  - Grey Light: `#d5e0e7` (`--vyos-grey-light`)
  - Grey Silver: `#f3f5f8` (`--vyos-grey-silver`)
  - Grey Whitish: `#f6f8fa` (`--vyos-grey-whitish`)
- **Primary & Accent**:
  - Orange: `#ff9101` (`--vyos-orange`), Hover: `#ffbf12` (`--vyos-orange-hover`), Active Light: `#fff5db` (`--vyos-orange-active`), Active Dark: `rgba(255, 145, 1, 0.2)`
  - Orange Redish (links/table ids): `#fd5523` (`--vyos-orange-redish`)
  - Orange Deep / Deep Dark: `#4d371f` / `#362b23`
  - Green: `#47d682` (`--vyos-green`), Hover: `#93ebb8` (`--vyos-green-hover`)
  - Red: `#f65555` (`--vyos-red`), Hover: `#ff8c8c` (`--vyos-red-hover`)
  - Alert Red (counters/banners): `#eb5757` (`--vyos-alert-red`)
  - Blue: `#2f80ed` (`--vyos-blue`), Cyan: `#40ebe1`, Purple: `#c255f6`
- **Shadows**:
  - Card / Surface: `var(--vyos-shadow)` (`0 4px 16px rgba(0, 0, 0, 0.04)`)
  - Toast / Notification: `var(--vyos-shadow-notification)` (`0 4px 16px rgba(0, 0, 0, 0.08)`)
  - Dropdown / Popover / Context Menu: `var(--vyos-shadow-dropdown)` (`0 4px 24px rgba(0, 0, 0, 0.08)` light, `0 4px 24px rgba(0, 0, 0, 0.32)` dark)
- **Tooltip & Skeleton**:
  - Tooltip background: `rgba(48, 50, 55, 0.9)` (light) / `rgba(103, 109, 124, 0.9)` (dark), `6px` radius, `14px / 500`, white text.
  - Skeleton shimmer (`[data-slot="skeleton"]`): Penpot linear sweep animation, automatically disabled under `prefers-reduced-motion: reduce`.

## 3. Shared Component Library (`@/components/vyos`)

**Strict reuse rule**: Always import from `@/components/vyos` instead of hand-rolling styles or importing `@unrealshadow/ui-kit/components/button` directly in pages or feature components. Inside `src/components/vyos/`, wrapper primitives (`VyosButton`, `VyosInput`, `VyosCheckbox`, `ToggleSwitch`, etc.) must compose on top of `@unrealshadow/ui-kit` components rather than hand-rolling raw native elements.

| Component / Helper | Purpose |
| --- | --- |
| `VyosButton`, `vyosButtonClass` | All buttons (and `<Link>` styled as buttons). Variants: `primary`, `danger`, `success`, `neutral`, `outline`. Sizes: `md` (40px), `sm` (32px). Supports `loading` and React 19 `ref`. |
| `FormField`, `VyosInput` | Standard form label + error text wrapper and 32px/40px text input with Penpot 2px solid border on hover (`#FFBF12`), focus (`#FF9101`), and error (`#F65555`) with no outer glow. |
| `vyosFieldShellClass` | Shared shell classes for composite inputs (e.g., prefix badges, tag multi-select). |
| `vyosSelectTriggerClass`, `vyosDropdownContentClass` | Shared 32px dropdown trigger and floating menu/popover container (`--vyos-shadow-dropdown`). |
| `SearchField` | Standard 32px toolbar search box with clear button and optional `error` message. |
| `VrfSelect` | Reusable VRF scope dropdown with `StatusDot` and loading skeleton. |
| `AlertBanner` | Standard inline alert/error/warning/success/info banner. Supports `title`, `action`, `onDismiss`, and `codeBlock` (for `WriteApiUnavailableError` CLI fallback). |
| `showSuccessToast`, `showErrorToast`, `showWarningToast`, `showInfoToast`, `showToast` | Penpot toast notifications with colored left stripe and `--vyos-shadow-notification`. |
| `CloseCircleButton` | Circular close button (`sm` 24px for mobile sheets, `md` 32px for desktop modals/drawers). |
| `MenuActionItem` | Action rows in context menus (`density="menu"`), mobile sheets (`density="sheet"`), and drawer footers (`density="drawer"`). Neutral at rest; hover/focus shifts to red (`tone="danger"`), green (`tone="success"`), or neutral (`tone="default"`). |
| `ConfirmAction` | Inline confirmation popover (desktop) / bottom sheet (mobile) with `danger` (red), `success` (green), or `warning` (orange) confirm buttons. |
| `StatusDot` | 6px (`sm`) or 8px (`md`) status indicator (`active`, `error`, `warning`, `disabled`). |
| `CounterBadge` | `#EB5757` rounded pill badge for alert counts. |
| `TagPill` | Selectable filter pill (`Static`, `BGP`, etc.) with Penpot orange focus ring. |
| `VyosCheckbox` | Accessible checkbox (`checked`, `indeterminate`, `disabled`). |
| `ToggleSwitch` | Accessible 36×22 switch. |
| `InterfaceChip` | Clickable or static interface/VRF chip (`sm` h-6 in tables, `md` h-8 in drawers) using `InterfaceTypeIcon` / `VrfIcon`. |
| `ResponsiveTable`, `cycleSort`, `SortTriangles` | Desktop/tablet shadcn `<Table>` + mobile card list + 3-state sort (`asc → desc → null`) + Penpot `loading` skeleton rows (real headers + 3×38px rows). |
| `ResponsiveModal` | Desktop `<Dialog>` + mobile bottom `<Sheet>` using `VyosButton` and `CloseCircleButton`. |
| `ResponsiveDrawer` | Desktop right drawer + mobile bottom `<Sheet>` using `CloseCircleButton`. |
| `EmptyState`, `EmptyIllustration` | Unified empty & filtered-empty states (`actionLabel`/`onAction` optional). |
| `FloatingAddButton` | Mobile floating circular primary `+` button (`lg:hidden`). |
| `ActionTooltip` | Accessible Radix/ui-kit tooltip wrapper. |
| `VyosLoader` | Penpot 48×48 4-tile `#FF9101` loading animation (static 3-tile frame under `prefers-reduced-motion`). |

## 4. Interaction & Visual Conventions

1. **Buttons (Dark Mode Contrast)**: Primary (`#FF9101`) solid buttons use **white text in both Light and Dark mode** (matching Pixso Dark screens); danger (`#F65555`) and success (`#47D682`) solid buttons use **white text in Light mode** and **`#303237` text in Dark mode** (handled automatically by `VyosButton`).
2. **Legacy Hover Color Ban**: Never use `#E68200` for orange button hover — Penpot specifies `#FFBF12`.
3. **Destructive / Toggle Action Rows**: Always use `MenuActionItem`. Buttons stay neutral grey at rest; **Deactivate / destructive** turns red (`#F65555`) on hover/focus and uses `PowerOff`; **Activate** turns green (`#47D682`) on hover/focus and uses `Power`. Icons inherit `currentColor`.
4. **Tooltips**: Never use native HTML `title="..."` attributes. Always use `ActionTooltip`.
5. **Tables & Sorting**: Use `ResponsiveTable` and `cycleSort` so clicking a sortable column header cycles `asc → desc → default (null)`.
6. **Interface Type Icons**: Always render `InterfaceTypeIcon` (not bare `InterfaceIcon`) so bridges (`#FF9101`), bonds (`#47D682`), and Ethernet/other interfaces (`#2F80ED`) show the right icon and color, with `muted={!item.active}` when inactive.
7. **Topology Graph (`@xyflow/react`)**:
   - Desktop/tablet: left-click toggles highlight of node + connected edges; right-click opens `<NodeToolbar>` context menu.
   - Mobile (`<768px`): tap (`onNodeClick`) highlights only; **450ms touch long-press** (cancelled on >8px move) opens the mobile bottom `<Sheet>` context menu.
   - Simple-view nodes display `[StatusDot][InterfaceTypeIcon][name]`.
8. **Responsive Breakpoints**:
   - Mobile `< 768px` (`useIsMobile()`): bottom sheets, card lists, `FloatingAddButton`.
   - Tablet `768px – 1023px`: compact toolbar/table layout.
   - Desktop `>= 1024px` (`lg:`): full sidebar, full tables, top→bottom graph layout.
9. **Light / Dark Theme & i18n**:
   - Every new component must support both Light and Dark themes.
   - Every user-visible string must exist in both `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` (keep theme labels `'浅色'` / `'深色'`).
10. **Skeletons & Loading States (Penpot `Skeletons` / `Animations`)**:
    - Table pages (`Routing`, `VRF`, `Interfaces` Table View) keep real section titles & column headers and render `ResponsiveTable` with `loading` (`3 × 38px` skeleton bars with `4px` gap on desktop/tablet; skeleton cards on mobile).
    - Topology / Nodes View renders the dotted workspace canvas with a centered `VyosLoader`.
    - Toolbars disable search inputs, filter controls, and primary action buttons while loading; the `View` switcher stays enabled.
    - Dashboard uses `DashboardSkeleton` with structural labels and value/chart/donut skeletons.

## 5. Dashboard Architecture & Planned Enhancements

- **Config-driven auto layout (no drag-and-drop grid builder)**: Dashboard uses a fixed 3-band skeleton (Hardware / Routing & VPN / Services) that automatically hides unconfigured modules and reflows grid columns based on VyOS runtime/config state. Do not introduce Grafana-style drag/resize grids or persist UI layout into VyOS `config.boot`.
- **Registry-style service cards (expand as services are implemented)**: As concrete service/VPN/network modules are built (e.g., WireGuard, DHCP, L2TP/PPTP, OpenVPN, VRF/interface summaries), register their Dashboard summary cards to appear automatically in Row 3 when configured, ordered by priority.
- **Planned lightweight enhancements** (drawn from Penpot `Backup` designs, to revisit as features land):
  - Clickable `CPU` / `RAM` / `Storage` cards opening a `ResponsiveDrawer` with hardware details (cores, frequency, memory, disk mounts).
  - `Routes` widget showing IPv4 / IPv6 tabs only when IPv6 routes exist, and hiding zero-count protocols.
  - Conditional `Last Alerts` summary block that surfaces only when active alerts or link/tunnel failures exist.
  - Optional lightweight `localStorage` show/hide visibility popover (with "Reset to automatic") only if the number of active cards grows large (6–8+).

## 6. API Layer Architecture (`src/api/`)

Keep transport, mapping, and domain logic strictly decoupled. Do not add a monolithic `VyosApiClient` class or import from `src/components/` inside `src/api/`.

- `src/api/errors.ts`: Shared error types & helpers (`AuthExpiredError`, `WriteApiUnavailableError`, `isAuthExpired`, `assertNotAuthExpired`, `formatGraphqlError`).
- `src/api/http.ts`: Transport-only `VyosHttpClient` / `vyosHttp` (`getJson`, `execute`, `configureCommands`). Never import domain mappers or UI components here.
- `src/api/mappers/<domain>.ts`: Pure GraphQL/config response parsers (`shared.ts`, `config.ts`, `routing.ts`, `vrf.ts`, `interfaces.ts`, `dashboard.ts`).
- `src/api/modules/<domain>.ts`: Self-contained domain API functions, CLI command builders, and TanStack `queryOptions` (`auth.ts`, `dashboard.ts`, `routing.ts`, `vrf.ts`, `interfaces.ts`). New domains (e.g., `alerts.ts`, `logs.ts`, `bgp.ts`, `vpn.ts`) add one module + mapper without touching existing domains.
