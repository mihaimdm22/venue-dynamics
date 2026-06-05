# Apogee — Favicons & App Icons

Drop-in icon set for web, iOS, Android/PWA. Generated from `apogee-icon.svg`
(full-bleed), `apogee-icon-maskable.svg` (Android adaptive safe-zone) and
`favicon.svg` (simplified, high-contrast at 16px).

## Files

| File                                     | Size     | Use                                              |
| ---------------------------------------- | -------- | ------------------------------------------------ |
| `favicon.svg`                            | vector   | Modern browsers (scales to any tab size)         |
| `favicon.ico`                            | 16/32/48 | Legacy fallback (`sizes="any"`)                  |
| `favicon-16.png` / `-32.png` / `-48.png` | raster   | Explicit small sizes                             |
| `apple-touch-icon.png`                   | 180×180  | iOS home screen (full-bleed; iOS rounds corners) |
| `favicon-192.png` / `favicon-512.png`    | PWA      | Android / installable web app                    |
| `icon-maskable-512.png`                  | 512×512  | Android adaptive (`purpose: maskable`)           |
| `site.webmanifest`                       | json     | PWA manifest                                     |

## HTML `<head>` snippet

```html
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#0B1020" />
```

## Next.js (App Router)

Place `favicon.ico`, `apple-touch-icon.png`, and `icon.svg` (rename `favicon.svg`)
in `src/app/` — Next.js auto-generates the `<head>` tags. Put the rest + the
manifest in `/public`. See `metadata.icons` for explicit control.

## Regenerate

```bash
# PNGs + multi-size ICO (requires librsvg + ImageMagick)
for s in 16 32 48; do rsvg-convert -w $s -h $s favicon.svg -o favicon-$s.png; done
magick favicon-16.png favicon-32.png favicon-48.png favicon.ico
rsvg-convert -w 180 -h 180 apogee-icon.svg -o apple-touch-icon.png
rsvg-convert -w 192 -h 192 apogee-icon.svg -o favicon-192.png
rsvg-convert -w 512 -h 512 apogee-icon.svg -o favicon-512.png
rsvg-convert -w 512 -h 512 apogee-icon-maskable.svg -o icon-maskable-512.png
```
