# A-Triage Design System

All visual decisions in the dashboard flow from `dashboard/src/styles/tokens.css`.
Components consume tokens via Tailwind utilities (`bg-surface`, `text-fg-muted`,
`shadow-elevation-2`, `duration-fast`). Raw hex or `oklch()` values in component
files are forbidden.

## Principles

1. **Coherence over novelty.** Every component looks like it belongs in the same
   product. New colors, radii, or shadows are added to tokens before being used.
2. **Motion serves function.** An animation exists to orient the eye or to give
   feedback on an action. Decorative motion is rejected. See "Motion rules" below.
3. **Accessibility is not optional.** Contrast ratios, focus rings, reduced-motion
   support, and semantic HTML are part of every component from day one.
4. **Restraint over drama.** No gradients, glassmorphism, or neumorphism. Those
   read as decoration in a clinical tool.

## Color tokens

| Token | Purpose |
|---|---|
| `--color-canvas` | Page background |
| `--color-surface` | Card and panel background |
| `--color-surface-alt` | Subtle fill (table headers, code blocks) |
| `--color-surface-hover` | Hover state for interactive surfaces |
| `--color-fg` | Primary text |
| `--color-fg-muted` | Secondary text |
| `--color-fg-subtle` | Tertiary text and hints |
| `--color-primary` | Primary action / brand accent |
| `--color-success` | Successful outcomes, positive status |
| `--color-warning` | Degraded or pending status |
| `--color-danger` | Errors, destructive actions |
| `--color-info` | Neutral informational status |
| `--color-border`, `--color-border-strong` | Dividers, form borders |

Every semantic color also has a `-soft` variant (`--color-success-soft`) used for
backgrounds behind status badges.

## Motion rules

| Token | Duration | Use |
|---|---|---|
| `--motion-instant` | 80 ms | Hover, focus, button press |
| `--motion-fast` | 160 ms | Tooltip enter/exit, table row hover |
| `--motion-normal` | 240 ms | Page section entry, list stagger |

Hard rules:
- Nothing animates longer than 300 ms.
- Nothing animates unless it has a documented purpose.
- All motion is wrapped in `prefers-reduced-motion` (handled globally in
  `tokens.css` and by `MotionProvider`).
- No parallax, no bounce, no spring physics that overshoots.

## Component contracts

- **Button**: `variant` (primary/secondary/ghost/danger), `size` (sm/md/lg),
  `loading` (shows spinner, disables the button, sets `aria-busy`).
- **Input**: `invalid` prop drives red border and `aria-invalid`. Focus ring is
  always visible.
- **Badge**: `tone` (neutral/success/warning/danger/info/primary). Pill radius.
- **Card**: shadow elevation-1, hover elevation-2 (see `Card`), fixed 8px radius.
- **Table**: rows have hover background and never zebra-stripe; alignment by
  column type (left for text, right for actions, numeric for counts).

## Accessibility

- Focus rings: 2px outline in `--color-primary`, offset 2px. Never removed.
- Contrast: all text/background pairs meet WCAG 2.2 AA (4.5:1 for body text).
- Forms: every input has an associated `<label>` via `htmlFor`.
- Charts: every chart is wrapped in `<figure>` with a `<figcaption>` and an
  `aria-label` describing what the chart shows.
- Motion: `prefers-reduced-motion: reduce` collapses every animation and
  transition to 0.001 ms.

## Adding new components

Before adding a component:
1. Can an existing component be adapted with a prop? Prefer that.
2. If not, add it to `src/components/ui/` and consume tokens only.
3. Write a test in `tests/` covering the empty, error, and loaded states.
4. Update this document with the new component's contract.