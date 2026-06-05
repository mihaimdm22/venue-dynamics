# Apogee — Spacing, Grid, Radius, Elevation & Motion

The structural foundations beneath color and type. Tokens in
[`apogee-foundations.css`](./apogee-foundations.css).

## Spacing — 4px base, 8pt rhythm

One base unit = **4px**. Compose layouts on multiples of 8 (use 4px only for
tight icon/text gaps). Token suffix = pixel value.

| Token       | px  | rem  | Typical use                   |
| ----------- | --- | ---- | ----------------------------- |
| `space-2`   | 2   | .125 | hairline nudge                |
| `space-4`   | 4   | .25  | icon ↔ label                  |
| `space-8`   | 8   | .5   | tight stack                   |
| `space-12`  | 12  | .75  | compact padding               |
| `space-16`  | 16  | 1    | default gap / control padding |
| `space-24`  | 24  | 1.5  | card padding, grid gutter     |
| `space-32`  | 32  | 2    | block spacing                 |
| `space-48`  | 48  | 3    | section spacing (mobile)      |
| `space-64`  | 64  | 4    | section spacing               |
| `space-96`  | 96  | 6    | major section (desktop)       |
| `space-128` | 128 | 8    | hero padding                  |

## Layout grid

- **12 columns**, gutter `24px` desktop / `16px` mobile.
- **Breakpoints:** `sm 480` · `md 640` · `lg 768` · `xl 1024` · `2xl 1280`.
- **Containers:** content max `1200px`; prose/reading max `720px`
  (≈66ch); page side margins `24px` mobile, `48px`+ desktop.
- The product's split view (chat ↔ live order panel) target: chat `minmax(0,1fr)`,
  order panel fixed `380–440px` on `lg+`, stacked below `lg`.

## Radius

| Token         | px   | Use                               |
| ------------- | ---- | --------------------------------- |
| `radius-xs`   | 4    | tags, inline chips                |
| `radius-sm`   | 8    | inputs, small buttons             |
| `radius-md`   | 12   | **default** buttons, fields       |
| `radius-lg`   | 16   | cards, the order summary          |
| `radius-xl`   | 24   | modals, hero cards                |
| `radius-2xl`  | 32   | feature panels                    |
| `radius-full` | 9999 | pills, avatars, the starter chips |

## Elevation (shadows)

Ink-tinted, cool. Use sparingly; prefer borders + surface tints on light UI.

| Token        | Value                                                           | Use                             |
| ------------ | --------------------------------------------------------------- | ------------------------------- |
| `shadow-sm`  | `0 1px 2px rgba(11,16,32,.08)`                                  | resting controls                |
| `shadow-md`  | `0 4px 12px rgba(11,16,32,.10)`                                 | cards, popovers                 |
| `shadow-lg`  | `0 12px 32px rgba(11,16,32,.14)`                                | modals, the confirm dialog      |
| `shadow-xl`  | `0 24px 60px rgba(11,16,32,.20)`                                | hero, spotlight                 |
| `glow-brand` | `0 0 0 1px rgba(91,75,230,.25), 0 8px 30px rgba(91,75,230,.30)` | focused/brand cards             |
| `glow-apex`  | `0 0 24px rgba(255,193,94,.45)`                                 | the apex accent, confirm moment |

## Motion

Calm and confident; motion should feel like _arrival_, never bounce for its own
sake. The one signature flourish is the **apogee** easing — a gentle overshoot,
like a cap reaching its peak and settling.

| Token           | Value                          | Use                                   |
| --------------- | ------------------------------ | ------------------------------------- |
| `dur-fast`      | 120ms                          | hovers, toggles                       |
| `dur-base`      | 200ms                          | most transitions                      |
| `dur-slow`      | 320ms                          | panels, dialogs                       |
| `dur-slower`    | 480ms                          | celebratory (confirm, total count-up) |
| `ease-standard` | `cubic-bezier(.2,0,0,1)`       | default in/out                        |
| `ease-rise`     | `cubic-bezier(.16,1,.3,1)`     | content ascending into place          |
| `ease-apogee`   | `cubic-bezier(.34,1.56,.64,1)` | **signature** — the peak settle       |

**Signature uses:** the live order total counts up (`dur-slower`, tabular mono);
the apogee point in the mark gently pulses; on **confirm**, a brief gold apex
glow + confetti (`framer-motion`). Always honor `prefers-reduced-motion: reduce`
— drop transforms/confetti, keep instant state changes.
