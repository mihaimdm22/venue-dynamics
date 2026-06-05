# Apogee — Social Assets

| File                          | Size     | Use                                                                   |
| ----------------------------- | -------- | --------------------------------------------------------------------- |
| `apogee-avatar-512.png`       | 512×512  | Profile picture (full-bleed; platforms auto-round to circle/squircle) |
| `apogee-og.png` (+ `.svg`)    | 1200×630 | Open Graph / Twitter card — link-preview image                        |
| `apogee-cover.png` (+ `.svg`) | 1500×500 | Profile banner / cover                                                |

## Open Graph tags

```html
<meta property="og:title" content="Apogee — the event experience platform" />
<meta property="og:description" content="Plan any event in one conversation. By Venew Dynamics." />
<meta property="og:image" content="https://[domain]/apogee-og.png" />
<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
```

## Banner safe zones

The 1500×500 cover works as a generic banner. When used as a platform header,
keep the lockup + tagline in the **left-center 60%** — avatars and UI overlays
crop the bottom-left (X) and corners (LinkedIn). Re-crop from the `.svg` source if
a platform needs exact dimensions (e.g. LinkedIn personal 1584×396, company
1128×191; X header 1500×500).

## Regenerate

```bash
python3 /tmp/build_social.py   # or see brand/guide build notes
rsvg-convert -w 1200 -h 630 apogee-og.svg -o apogee-og.png
rsvg-convert -w 1500 -h 500 apogee-cover.svg -o apogee-cover.png
rsvg-convert -w 512 -h 512 ../favicon/apogee-icon.svg -o apogee-avatar-512.png
```
