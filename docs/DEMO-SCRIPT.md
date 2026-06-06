# DEMO-SCRIPT.md — Apogee 90-second pitch (two-sided loop)

> The canonical demo narration. Numbers are **pinned to the master plan Part C / the GC-R1 golden**
> (engine = test = deck). Catalog: EXPERT 200 · BASE 100 · VIP 260 · OUTDOOR 80 · AFTERPARTY 50
> RON/grad · BANQUET 560/attendee · VAT 21% embedded · EUR rate 5.0. Run the loop **offline on
> PGlite** — no cloud, no API key. Pre-seed first (see §Fallback).

---

## Before you walk on stage (30 seconds of setup)

```bash
pnpm db:reset:local   # seeds the PGlite catalog from knowledge/ — the loop is now demoable offline
pnpm dev              # (or the built app) — the director side keeps an offline keyword fallback
```

The catalog is now **populated and published** from the seed. Everything below works even if the
Wi-Fi dies and even if the live PDF parse wobbles — see **§Fallback**.

---

## The 90-second narration

### Beat 0 — The hook (0:00–0:10)

> "Booking a 150-person graduation today means a dozen PDFs, three vendors, and a spreadsheet that's
> wrong by the time you send it. Apogee is **two sides of one conversation**: the venue uploads
> their offer once, and the class director books the whole night by chat — priced by an engine,
> not a salesperson."

### Beat 1 — Supply side: upload one PDF → a live catalog (0:10–0:30)

Open **`/admin`** (Star Global's side).

> "Star Global drops in their 2025 offer PDF." _(upload `Ofertă festivitate + banchet 2025.pdf`)_
> "Apogee reads it with a multimodal model and **extracts it into a live catalog** — packages,
> venues, artists, prices — staged for review so we never publish a hallucinated number."

Edit one line in chat, then **publish**.

> "I'll set EXPERT and hit **publish**. That's it — the catalog is now live."

### Beat 2 — Demand side: the director is quoted from THAT catalog (0:30–0:50)

Open **`/concierge`** (the class director, șef de promoție).

> "Now the high-school director opens their concierge — quoted from **exactly that catalog**. Liceu,
> **150 graduates**, EXPERT package, outdoor ceremony, banquet, afterparty."

The engine summary card builds:

| Line                   | RON/grad |                  Line total |
| ---------------------- | -------: | --------------------------: |
| Ceremony — EXPERT      |      200 |                  30,000 RON |
| Outdoor add-on         |       80 |                  12,000 RON |
| Banquet (560/attendee) |      560 |                  84,000 RON |
| Afterparty             |       50 |                   7,500 RON |
| **Total**              |  **890** | **133,500 RON** (≈26,700 €) |

> "**890 RON per graduate — 133,500 RON** for the whole night. VAT is already embedded."

### Beat 3 — The coach moment: cross 150, the band is INCLUDED (0:50–1:05)

This is the beat that lands.

> "Watch this — because they're at **150 graduates**, they just crossed a threshold. The **live band
> is INCLUDED. Plus zero.** The concierge coaches them to the value the venue built into the offer —
> it doesn't just quote, it advises."

`Live band — INCLUDED (≥150) → +0` appears on the card; the total **stays 133,500 RON**.

### Beat 4 — The upsell that still feels like a deal (1:05–1:20)

> "They want a headliner. Add **Antonia — €7,500**. Spread across 150 grads that's
> **250 RON/grad** (7,500 × 5.0 ÷ 150), so the plan goes to **1,140 RON/grad → 171,000 RON**. One
> line, re-priced live."

> "And if the class grows to **200**, they cross the next threshold — a **national artist is
> INCLUDED** (INNA at €22,000 would otherwise be 550 RON/grad). The bigger the class, the better the
> per-grad math. The engine makes scale feel generous."

### Beat 5 — Book it → QR (1:20–1:30)

> "**Book it.**" _(the plan is confirmed; `confirmOrder` mints the booking)_ "We land on a
> shareable **`/order`** page with a **QR code** — the director shows it to the class, scans straight
> to the plan. Upload to booked, both sides, one conversation, one offline machine."

---

## The exact numbers (say these, don't round)

- **150 grads, EXPERT + outdoor + banquet + afterparty = 890 RON/grad → 133,500 RON** (≈ 26,700 €).
- **Live band INCLUDED at ≥150 → +0** — the threshold-coach beat ("you just crossed 150").
- **+ Antonia €7,500 = 250 RON/grad** (7,500 × 5.0 ÷ 150) **→ 1,140 RON/grad → 171,000 RON**.
- **200 grads → national artist INCLUDED (≥200)**; INNA €22,000 would be 550 RON/grad.
- VAT **21% embedded** (133,500 RON total → 23,169.42 RON VAT); EUR at **5.0**.

> The engine, the golden test, and this deck all carry the same numbers. If the card on screen ever
> disagrees with this list, the demo is wrong, not the script — stop and re-seed.

---

## §Fallback — the pre-seed safety net (read this twice)

The PGlite catalog is **pre-seeded** by `pnpm db:reset:local` (from `knowledge/`), so the catalog is
**always populated and published** before you start. The live "upload & extract one PDF" in **Beat
1 is a moment _on top of_ the seed — not a dependency of it.**

- **If the live PDF extraction wobbles on stage** (slow vision call, scanned-PDF miss, no network):
  don't panic and don't wait on it. Say _"we've already got Star Global's catalog loaded"_ and go
  straight to **Beat 2** — the **seeded catalog drives the entire director demo** (Beats 2–5)
  unchanged.
- **The e2e mirrors this:** `e2e/full-loop.spec.ts` exercises the **seeded path**, so the automated
  proof of the loop **never depends on a live parse**. The extract step asserts the row reaches
  staging/publish; the quote is served from the seeded+published catalog regardless.
- **If the model API is down entirely:** the director side keeps an **offline keyword fallback**, so
  `/concierge` still builds the plan. The whole loop runs on **one offline laptop**.

The order of operations that can never fail: **seed → (optionally) show the live upload → drive the
director from the seed.** The upload is the wow; the seed is the floor.
