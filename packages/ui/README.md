# @venue/ui — Apogee design system

Import everything from the barrel: `import { Button, Card, cn } from "@venue/ui";`

Do **NOT** run `shadcn init` / `shadcn add` in `apps/web` — the primitives live here; add new
ones to `packages/ui/src/components/ui` and re-export from `src/index.ts`.

The app shell is **light body + dark Ink nav**. `<html>` has no `dark` class; the nav and the
mobile sheet scope their own `.dark`. Use **`bg-card`** for component surfaces, never raw `bg-white`.

## Token cheatsheet (Tailwind v4 utilities, themed by `apps/web/src/app/globals.css`)

| Utility                                    | Resolves to                          | Use for                                       |
| ------------------------------------------ | ------------------------------------ | --------------------------------------------- |
| `bg-background` / `text-foreground`        | Apogee bg / fg (theme-aware)         | page surfaces + body text                     |
| `bg-card` `text-card-foreground`           | surface                              | **component surfaces — never raw `bg-white`** |
| `bg-primary` `text-primary-foreground`     | Violet brand                         | primary actions                               |
| `bg-secondary` / `bg-muted`                | muted surface                        | chips, inactive states                        |
| `bg-accent` `text-accent-foreground`       | **neutral muted surface — NOT gold** | ghost/outline hovers                          |
| `bg-accent-gold` `text-on-accent`          | **Gold**                             | the ONE apex moment per view (use sparingly)  |
| `text-fg-muted` / `text-muted-foreground`  | secondary text                       | captions, meta                                |
| `border-border`                            | theme border                         | dividers, card borders                        |
| `font-display` / `font-sans` / `font-mono` | Playfair / Inter / JetBrains Mono    | headlines / UI / prices                       |

**Footgun:** `accent` ≠ gold. shadcn's `accent` token is a neutral surface; Apogee Gold is `accent-gold`.
**Money/data:** use `font-mono` + `tabular-nums`. Romanian strings run ~30% longer — reserve width.

## Primitives

`Button` `Card` `Dialog` `Input` `Label` `Select` `Badge` `Tabs` `Sheet` `Skeleton` `Toaster` (sonner),
plus `cn` and the shared `ClassPlanSummary`. `Toaster` is a client component — render it once in the
app shell, import it only in client boundaries.
