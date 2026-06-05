---
title: Graduation Concierge — The Regret-Free 10x Plan
challenge: "Graduation Concierge (Hack A Ton 2026, proposed by Star Global Academic)"
event: "Hack A Ton 2026 · Ambasada · ThePlace, Mamaia · June 5–7, 2026 · ~42h build to Sunday-noon freeze"
stack: "Next.js (App Router) + Vercel AI SDK · TypeScript + Zod · Tailwind/shadcn"
team: "Solo founder orchestrating 4 parallel Claude Code instances via Conductor (git worktrees)"
date: 2026-06-05
status: "Adversarially reviewed — decisions locked, ready for writing-plans"
---

# Graduation Concierge — The Regret-Free 10x Plan

> **Challenge (Star Global Academic, Hack A Ton 2026):** Build a _conversational booking agent_ for academic events. The customer describes what they want in plain language; the agent assembles a package from a catalog, adapts to budget, upsells sensibly, confirms, and hands back a clear **itemized order summary**.
>
> **Judging (priority order):** (1) does it assemble the **RIGHT package through conversation** — _the explicit differentiator_; (2) UX & naturalness; (3) edge cases — mid-chat changes, multiple attendees, discounts; (4) correctness of the summary vs catalog rules & prices; (5) creativity — multilingual + smart upsells.
>
> **Deliverables:** Git repo + README + run instructions · a live demo ending in a confirmed itemized order · a 5-minute Problem/Solution/Demo pitch. **Prizes:** €1,000 first place **+** "up to €500 if Star Global adopts your solution."

This document was produced by a 14-agent research-and-synthesis pass (6 research streams → catalog + vision → 5 drafted sections → an adversarial completeness/feasibility critic) and then hardened. The critic independently verified the catalog arithmetic to the ban and confirmed the plan is **genuinely 10x and shippable in the window**; the inconsistencies it found are resolved in **§0 Locked Decisions**, which governs the rest of the document.

---

## Executive Summary

**The bet.** Most teams will build "a graduation chatbot." We build the **Regret-Free Graduation Concierge**: an agent that assembles the _right_ package by _talking_ to a family, adapts live to budget and catalog rules, and **provably cannot misprice the order** — ending in a shareable, itemized plan the whole family can co-decide on. A flawless core plus a live budget-pivot and a shareable family QR beats five half-working features.

**The architectural spine that wins (and de-risks) the demo:** _LLM proposes, deterministic code disposes._ The language model only selects catalog items and quantities via typed tool calls; a pure, unit-tested TypeScript **pricing/rules engine** owns every price, discount, total, and rule (R1–R13). The model never does arithmetic and never free-types the summary. This single decision wins the highest-weighted, hardest-to-fake criterion (#4 correctness) and kills the most common live-demo failure (hallucinated RON figures).

**The one thing the demo must make judges feel:** _"It assembled the RIGHT package by talking to me — and I can trust every number on it."_ (Rubric #1 fused with #4.) Everything on stage orbits that sentence: the agent **reasons out loud** ("+a video so grandparents abroad can watch"), a **live itemized cart** animates every change with the new RON+EUR total, and a **mid-chat budget pivot re-prices instantly** without a restart.

**Scope ladder (climb strictly in order):**

- **Floor (bulletproof, ship 100% first):** deterministic catalog + pricing/rules engine → tool-loop concierge that _infers then proposes a tiered package_ → live generative-UI cart → visible "why" reasoning → EN/RO per-message mirroring (treated as core) → one-explicit-confirm gate → itemized summary with booking ref → provider fallback.
- **Target (the two jaw-drops we actually ship):** **Wow #1 — live mid-chat budget pivot** (pure deterministic re-pack, low risk, build first) and **Wow #2 — shareable family booking link + QR** (the brief's own stretch goal, most memorable beat).
- **Ceiling (only if the core is truly done):** Higgsfield gown/photo preview (pre-cached, never on the critical path), conversational reschedule/modify.

**Execution:** a solo founder acts as _contract author + integration bottleneck_, fanning work to **4 parallel Conductor lanes** behind one frozen `types.ts` contract, with disjoint directory ownership and timed integration windows. Floor version runs by **Sat ~14:00**; **T-6h feature freeze**; **hard code freeze Sun noon**; ~6h buffer for rehearsal + a recorded backup video.

**Why Star Global would adopt it (the €500 hook):** deterministic correctness = trust; multilingual = international students; shareable link = organic referral + less staff back-and-forth. It deploys "by editing one catalog file." Every core decision doubles as an adoption argument.

> **Update (real data, canonical):** This plan is now grounded in Star Global's **actual 2025 catalog** and the real **Track-2 grading rubric** — see **§0.5**, which supersedes the illustrative v1 catalog/demo where they differ.

---

## 0. Locked Decisions (read this first — it governs the rest of the document)

The adversarial review confirmed the plan is 10x and feasible and surfaced fixable inconsistencies. The following decisions are **LOCKED** and **override any conflicting phrasing in later sections** (later sections preserve their original drafting for depth and rationale).

- **D1 — ONE frozen contract.** The canonical `src/lib/contracts/types.ts` is the version in **§Technical Architecture → "Data model"** (the richer shape: `Sku` union for catalog ids, `Money = { bani, ron, eur }`, `LineItem` with `lineId`/`source`/`meta`, `Cart` with `chatId`/`lines`, plus `BookingSummary`, `Violation`, `MutationResult`, and the tool Zod schemas). Any alternate type shapes shown elsewhere (e.g. the Execution section's `eurApprox`/`CartItem` sketch) are **illustrative only — the Architecture types win.** Freeze this file in the Foundation hour; every lane imports it; changes flow through `.context/contract-changes.md` and are applied by the founder. A contract-guard check rejects unauthorized diffs to the file.
- **D2 — Rounding is pinned.** One `roundBani()` helper implements **ROUND_HALF_UP via integer math** (never `Math.round`/banker's). All golden snapshots are generated from it; a boundary test asserts `.5` rounds up. The printed VAT in any example uses this function (the rendered summary in §Conversation uses **182.85 RON**, the value `roundBani` produces for a 1,053.55 total).
- **D3 — Early-bird (R9) resolved.** −5% applies to the **entire subtotal (including any bundle)**, after R5/R6, before VAT presentation. The "does not reduce a bundle below its bundle price" clause is **deleted**. (GC-1 already reflects this.)
- **D4 — Promo codes are NOT in the live demo.** The `applyDiscountCode` tool exists and handles unknown codes gracefully ("no active code right now — you're already getting the 5% early-bird"), but **no `STAR10` is seeded** and there is **no promo step in R10**. The demo demonstrates discounts only via **R5 (group guest), R6 (photo+video combo), and R9 (early-bird)** — all deterministic and snapshotted.
- **D5 — `optimizeForBudget` is a first-class, tested function** (the Wow #1 jaw-drop). Deterministic value-ranked swap order: drop/downgrade the highest-price, lowest-emotional-value items first (`VIDEO_FULL`→`VIDEO_HIGHLIGHT`→drop; `PHOTO_PREMIUM`→`PHOTO_STANDARD`→`PHOTO_BASIC`), never sacrificing ceremony seat, gown, or confirmed guests/after-party unless explicitly asked. It returns a **fully re-validated `BookingSummary`** (re-evaluating R6/R9 after every swap) and ships with **≥3 golden tests**. It does not go on stage until those tests are green.
- **D6 — FOUR parallel lanes** (matching the "cap at 3–4 for a solo founder" rule): **Lane A** = Catalog + Pricing/Rules engine (they co-evolve); **Lane B** = Agent + Tools + chat API route (the differentiator — founder-led); **Lane C** = Chat UI + live Order card + shareable `/order/[id]` page; **Lane D** = i18n (EN/RO) + demo seed + README/pitch. Foundation and all integration are the **founder, serial**. The "six tracks" table in §Execution maps onto these four owners (B/D folded; E/F folded into A/C/D owners as noted).
- **D7 — Guest cap vs discount thresholds.** Bundle-included guests **count toward the R8 cap (max 10/graduate)** but **do NOT count toward R5's 4/7 discount thresholds** (only à-la-carte `EXTRA_GUEST` do). Golden test at the boundary.
- **D8 — Persistence + providers decided at H0.** The demo runs on a **single long-lived `next dev` server with an in-memory store (explicitly NOT serverless)** so `/order/[id]` survives the QR scan on a second device; Vercel KV is the documented production swap. In the Foundation hour, **authenticate the LLMok `AMBASADA26` endpoint AND one Gateway fallback**, and fetch real model IDs from the Gateway `/v1/models`. **Model IDs in this document are illustrative** and must be verified, not copied.
- **D9 — Naming (no collisions).** Bundles are **Essentials / Classic / Grand**; photo tiers display as **Essential / Standard / Premium** (ids `PHOTO_BASIC/STANDARD/PREMIUM`); video tiers as **Highlight / Full**. No tier shares a display name with a bundle. Where later sections say "Classic photo set," read "**Standard** photo set (40 photos)"; where they say a "Grand" photo tier, read "**Premium**."
- **D10 — Honest window.** ~**42h of build** (Fri ~18:00 → Sun 12:00 freeze) inside the 48h on-site. Floor version by **Sat ~14:00**; **T-6h feature freeze**; ~6h buffer to demo. Integration windows are scheduled at human-staffable times (no solo 04:00 merge).
- **D11 — The engine is the un-routable-around lane.** Lane A (pricing/rules engine) is the one lane nothing else can compensate for. It gets the founder's pairing priority and a **tagged last-green snapshot** to revert to. If the engine is RED at an integration window, that is the **all-hands stop — ahead of any wow**.
- **D12–D15 — Real-data update (canonical).** We now have Star Global's actual 2025 offer documents and the real Track-2 grading. **§0.5 is canonical and supersedes the illustrative v1 catalog/demo below where they conflict.** In short: (**D12**) build and pitch to the **Track-2 six-criteria weighted rubric** — _Working demo with real data is 25%, our single biggest edge_; (**D13**) seed the engine with the **real catalog v2** (per-graduate, per-class pricing); (**D14**) support **two personas** — the class representative (hero flow) and the individual graduate/family; (**D15**) add the new features the real data unlocks — **artist-economics engine, class-scale budget pivot, photo-location picker, toca designer, threshold coach.** The v1 catalog/architecture below remain valid as the engine's **rule/structure reference** (integer-bani model, R-rule mechanics, discount order) — only the items, prices, and demo are replaced by §0.5.

---

## 0.5 — REAL-DATA UPDATE (canonical): grounded in Star Global's actual 2025 catalog

The user supplied Star Global Academic's real 2025 offers (graduation kit, ceremony + banquet, personalized caps, the Forward Music artist roster, photo-session locations) and the Hack A Ton **challenges index with the real grading**. This section is **canonical**. The engine design, contract, architecture, lanes, timeline, and risk register elsewhere in this document are unchanged; only the **catalog data, the persona model, the feature set, and the rubric mapping** are updated here with the real facts.

### A. Who Star Global really is (use this in the pitch)

- Brand: **"The Sensation" — _Keep Calm & Graduate Like a Star._** Based in **Constanța**, on the Black Sea — the same coast as the hackathon (Mamaia). **15 years, 55,000+ graduates, 350,000 clients, 1,500+ events**, ~40k Facebook / 8k Instagram. The most influential youth-events community in Constanța.
- They are **producers, not intermediaries** ("producători, nu doar intermediari"). They already run **QR-code venue access + real-time email/SMS check-in**, and **their own photo app** (Absolvire.Shop) with **online payment via a per-album link** and **one-click reprint**. → Our concierge slots into a company that already thinks in apps and automation — a strong **post-event-feasibility** story (10% of the score).

### B. The real business model → the dual-persona reframe

The real catalog is sold **per class / per promotion, priced per graduate**, with **minimum headcounts** and **tier-unlock thresholds**. That upgrades the concierge from a single-cart bot into a **class-scale configurator** — richer math, bigger impact, and exactly what Star Global would deploy. **Two personas, one engine:**

1. **HERO — Class Representative** (șef de promoție / diriginte / parent rep) booking the whole promotion. Inputs the agent infers/asks: education level (gimnaziu / liceu / facultate), **headcount**, indoor/outdoor, **package tier (BASE / EXPERT / VIP)**, banquet venue, entertainment, afterparty, albums, per-graduate toca opt-in. The engine handles **per-graduate × headcount**, **minimum-participant** rules, and **threshold unlocks** (live band ≥150, national artist ≥200). This is the demo's headline flow — most inference, most "right package through conversation," biggest impact number.
2. **INDIVIDUAL — Graduate / Family** (matches the brief's literal wording): personalize my toca, order my album, **book a photo-shoot slot** at a location, add banquet guest seats. Simpler, relatable; shown as a 30-second second flow.

The concierge **detects the persona** from the opening message and adapts — itself a strong rubric-#1 / Solution-&-Innovation demonstration.

### C. Real catalog v2 (canonical seed data)

Currency **RON, VAT-inclusive**; EUR shown at ~5.0 for display only; integer **bani** internally (unchanged from the v1 engine).

**C1 · Festivitate de Absolvire — ceremony packages (per graduate):**

| Package          | Price/grad (RON) | Min participants | Highlights                                                                                                                                                                                                                                                                                                      |
| ---------------- | ---------------: | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BASE**         |          **100** | 25 / class       | robă rental, tocă (kept), eșarfă + insignă personalizate (kept), diplomă pe catifea, gift box, 1 photographer/class, post-ceremony photo session, server access                                                                                                                                                 |
| **EXPERT**       |          **200** | 20 / class       | BASE + class/promotion-head medals & diplomas, orange-carpet session, photobooth + 360 videobooth, nostalgia photocorner, mascot, insta-frames, 3 photo corners, livestream, 4K film + after-movie, 1 pro session in 20+ partner locations, full organization (MC, sound, fireworks, prezidiu, crew, transport) |
| **VIP**          |          **260** | 20 / class       | EXPERT + trophies/distinctions, walk-of-fame video, year-book, studio session, prosecco van + lemonade/drinks bars, grand entrance, presenter, cold-drinks free bar, premium boxes                                                                                                                              |
| _Outdoor add-on_ |          **+80** | —                | modular stage + outdoor sound + ambient lighting, chiavari chairs for all, helium balloons, colored smoke & bubble shower, hydration points                                                                                                                                                                     |

**C2 · Per-graduate / per-class extras:** Tocă personalizată print digital **90** · hand-painted **200** · capac custom graphic **100** (in VIP) · buchete flori diriginți **100/buchet** · candy bar **50/grad** · producție robă (kept) **70/grad** · ecran LED **30/grad** · daily fireworks/confetti **30/grad** · prosecco stand & coffee bike **40/grad** · chiavari companion chair **15/buc**.

**C3 · Album de Absolvire** (min 20/class; diriginte gets a free album at ≥20): **Oferta I — 110/grad** (hardcover 20×20 cm, 15–25 photos + 6×9 magnet, custom graphics); **Oferta II — 140/grad** (hardcover 20×30 cm, 15–35 photos). Extras: plush cover **+60**, leather cover **+100**, canvas print **+70**.

**C4 · Banchet de Absolvire** (food min 100): **per-person venue price, VAT incl.**, including festive menu (appetizer + 1–2 mains), free-bar drinks, custom cake, multiple bars (gin/fruit/cheese/candy/ice-cream/lemonade/prosecco), entertainment (DJ+MC, live cafe concert sax/cello/piano, dance show, 360 videobooth, photobooth, instaframes), pro photo (1/class) + video (2–3 operators, crane, drone), security, card/bracelet/UV access, teacher meals + transport included. **Representative venues (per person):** ~**540–580 RON** (Porto del Sole, Del Mar Ballroom, Black Sea Horses, The View, Imago, Colonadelor, B'Arca…); **premium ballrooms 600–750 RON** (Ego Ballroom, Grand Melody, Le Diplomatic, Miraj by the Lake); clubbing/beach: Fratelli, Zoom Beach, Neversea Beach. **Threshold auto-unlocks (real rules):** **Live Band act INCLUDED at ≥150 graduates**; **National Artist act INCLUDED at ≥200 graduates**; **Afterparty at Sunrise** (DJ + free bar) **+min 50 RON/grad** (Neversea / Zoom / Alezzi Beach).

**C5 · Photo-session locations — the picker (26 real spots around Mamaia/Constanța):** Star Global only **intermediates scheduling (no extra fee)**; graduates pay each venue's own condition on-site. Examples: **Crama Rasova** (Mon–Fri 10:00–17:30, **75 RON/pers** incl softs + plăcintă dobrogeană); **Forest M** (Mon–Thu, **min 50 RON/grad**); **Neversea Beach** (from Jun 1, **min 30 RON/grad**); **Delfinariu** (daily 9:30–16:00, **2 RON** student ticket); plus Perryland Urban Farm, Restaurant 1896, Sandalandala (Vama Veche), Zoom Beach, Pescăria lui Matei (beach only), **La Scoica Land (Mamaia)**, Ruby Fish (until 12:00), **Club Nautic Pinguin (Mamaia)**, Velier Limanu, JT Watersports (green zone only), Portobella Beach (from Jun 10), Shut Up Beach (from Jun 1), Zbor Hub; **public/free:** Ovidius Park, Santa Maria Bay, Parcul Tăbăcăriei, Faleza Cazino/23 August/Ovidiu, Portul Tomis, Cheile Dobrogei. VIP includes an extra studio session at "Framed."

**C6 · National-artist roster (Forward Music Agency) — for the artist-economics feature:** real headliner fees (EUR + VAT, exclude rider/logistics): **INNA 22,000**; Carla's Dreams / The Motans / Irina Rimes 12–15k; Parazitii 12,000; Grasu XXL / Puya 10,000; **Minelli 9,000**; Iuliana Beregoi 8,500; **Antonia / Alina Eremia / Nicole Cherry 7,500**; Guess Who / La Familia 7,000; Mira 6,500; Feli / Randi / Rares Band 6,000; Satra B.E.N.Z. 6,500; Speak 5,000; down to small DJ/band sets **€800–2,500**. (The catalog states "offer valid 48h" — nice provenance to cite on stage.)

### D. The new features the real data unlocks ("what we can build from this")

1. **ARTIST-ECONOMICS ENGINE (flagship).** Given class size + per-grad budget headroom, deterministically compute `artistCostPerGrad = roundBani(feeEUR × eurRon / classSize)` (+ a logistics buffer) and show **which headliners fit**. This **reproduces Star Global's own rule** — their doc says _"Artist Național min 250 RON/abs,"_ and a **€7,500 artist ÷ 150 grads = 250 RON/grad ✓** (INNA €22,000 ÷ 200 = 550 RON/grad). Auto-unlocks: live band INCLUDED ≥150, national artist INCLUDED ≥200. → wins Solution & Innovation (20%), Working-demo-with-real-data (25%), and the sponsor's "smart upsells."
2. **CLASS-SCALE BUDGET PIVOT.** _"Keep it under X RON/graduate, all-in"_ → the engine re-packs across ceremony tier, banquet venue, afterparty, artist, and extras. Same deterministic `optimizeForBudget` as v1, now over the real per-grad model.
3. **PHOTO-LOCATION PICKER.** Recommend a shoot location by vibe / date-availability / per-person consumption minimum from the real **26-location** dataset (many in **Mamaia — the demo city**), honoring each venue's real conditions.
4. **TOCĂ DESIGNER + LIVE PREVIEW (Higgsfield; reserve/ceiling).** Pick or type a message (35 real templates exist), choose print (90) or hand-painted (200), and render a preview of the personalized cap via image-gen. Pre-cached hero asset for the demo; **never synchronous on the critical path.** → "creativity" + visual wow.
5. **THRESHOLD COACH.** The engine proactively surfaces _"you're at 150 graduates → the live band is now INCLUDED"_ and _"add 50 more graduates to unlock a national artist for free"_ — turning Star Global's real minimum rules into delight **and a recruitment nudge** (more graduates = bigger booking).
6. **QR CHECK-IN ECHO + SHAREABLE CLASS PLAN.** Star Global already runs QR venue access + email/SMS updates; our shareable `/order/[id]` (now a **class plan** a parent committee can co-approve) and booking QR slot directly into that existing operation.

### E. Updated worked example (real numbers — new golden case **GC-R1**)

Liceu promotion, **EXPERT pack outdoor**, **150 graduates**, banquet at a 560 RON/person venue, afterparty at sunrise:

- Ceremony: (200 + 80) × 150 = **42,000 RON**
- Album Oferta I: 110 × 150 = **16,500 RON**
- Banquet: 560 × 150 = **84,000 RON**
- Afterparty: 50 × 150 = **7,500 RON**
- Live Band act: **INCLUDED** (≥150) → 0 RON
- **Class total = 150,000 RON = 1,000 RON/graduate all-in** (≈ 30,000 €).

Add a **national artist (Antonia, €7,500):** `+roundBani(7500 × 5 / 150)` = **+250 RON/grad** → +37,500 → **187,500 RON (1,250 RON/grad)**. Engine note: _"INNA would be +550 RON/grad — over your ceiling."_ **Budget pivot "under 1,100 RON/grad":** drop afterparty (−50) and downgrade venue 560→480 → engine recomputes deterministically (this is a golden test; the engine owns the exact figure).

### F. Track-2 grading — the REAL scoring + crosswalk

The Graduation Concierge competes in **Track 2**, scored on **six weighted criteria** (not the sponsor's 5 — those describe what a great _solution_ looks like and feed Solution + Working-demo). **Build and pitch to this:**

|  Weight | Track-2 criterion                              | How we win it                                                                                                                    |
| ------: | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **25%** | **Working demo** (live, end-to-end, real data) | Deterministic engine + rehearsed golden path + backup video + **Star Global's REAL catalog/prices on screen**. Our biggest edge. |
|     20% | Problem & Impact                               | Real scale: classes of 100–200, 55k graduates, 1,500 events; **staff-hours saved per promotion**, quantified.                    |
|     20% | Solution & Innovation                          | Class-scale configurator, **artist-economics**, budget pivot, generative cart, dual-persona, multilingual.                       |
|     15% | Technology & architecture                      | "LLM proposes, engine disposes," typed tools, golden tests, provider fallback.                                                   |
|     10% | Pitch & communication                          | Scripted 5-min Problem/Solution/Demo, real brand story (_Keep Calm & Graduate Like a Star_).                                     |
|     10% | Post-event feasibility                         | "Edit one catalog file"; Star Global already runs apps/QR/online-pay; **€500 adoption + "first client."**                        |

**Crosswalk to the sponsor's 5 wishlist criteria (still satisfied):** right-package-through-conversation → Solution + Working demo; UX/naturalness → Working demo + Pitch; edge cases → Working demo; correctness → Tech/architecture + Working demo; creativity/multilingual → Solution & Innovation. **Prizes to name in the pitch:** €1,000 / €500 / €200 (Track 2) + perks (Xojo lifetime license, RareCloud credits, etc.) + Start Global "up to €500 if adopted" + "best build can become the sponsor's **first client**."

### G. What changes in the build (everything else in this document stands)

- **Catalog seed = real v2** (above). Engine mechanics, contract, architecture, lanes, timeline, and risk register = **unchanged**.
- **Extend the engine** with per-grad pricing × headcount, **minimum-participant** rules, and **threshold-unlocks** (live band ≥150, national artist ≥200) — a clean extension of R1–R13.
- **Add tools:** `setPersona`, `setClassSize`, `setEducationLevel`, `selectPackageTier(BASE|EXPERT|VIP)`, `setOutdoor`, `selectVenue`, `addEntertainment`, `fitArtists(budgetPerGrad)`, `pickPhotoLocation`, `designToca`.
- **Demo** leads with the **class-rep hero flow on real data**, then a 30-second **individual** flow (personalize a toca + book a Mamaia photo-shoot slot). See the updated demo notes in §Demo.

---

---

# Product Vision & 10X Reframe

## Graduation Concierge — _the conversational booking layer for academic celebrations_

> **Positioning statement.** Most teams will build "a chatbot that takes a graduation order." We are building the **Regret-Free Graduation Concierge**: a multilingual concierge that talks to a family the way a great event coordinator does — inferring what they actually need, assembling the _right_ package the first time, adapting live to budget and rules, and handing back a **shareable, correct, itemized plan** the whole family can co-decide on. It is not a form with a personality. It is the conversational operating system Star Global Academic could put in front of every graduating family next season by editing one catalog file.

The product reframes a transactional booking funnel into a **trust artifact**: a once-in-a-lifetime, multi-stakeholder, budget-sensitive, deadline-driven purchase, handled by an agent that _visibly reasons_ about the family's needs and _provably_ cannot misprice the order.

---

## The core insight & why now

A graduation booking is unusually hard for a form and unusually _easy_ for a good conversation:

- **It's emotional and high-stakes.** Families fear two things — overspending, and missing the once-in-a-lifetime moment (no video for grandparents abroad, no gown in the right size, guests left off the list). A form can't sense that; a concierge can.
- **It's multi-stakeholder.** The graduate decides, but parents and grandparents — often in another country — pay, attend, and co-approve. The natural unit of the sale is a _family_, not a logged-in user.
- **It's rule-heavy.** Gown sizing, guest caps, after-party minimums, photo/video bundling. These are exactly the rules a chatbot hallucinates and a deterministic engine nails.

**Why now:** agentic commerce has crossed from demo to frontier — Stripe + OpenAI shipped the Agentic Commerce Protocol and Instant Checkout in late 2025, and engaged conversational shoppers convert at roughly **4x** non-engaged sessions. Judges (founders, CTOs, senior engineers) will instantly recognize a polished _vertical_ agent that nails one emotional purchase as "a real product," not a toy. The Vercel AI SDK now makes the winning architecture cheap: an **LLM that proposes via typed tool calls over a deterministic pricing engine that disposes**, streamed into a live generative-UI cart. We can ship the bulletproof core _and_ one or two jaw-drop moments inside 48 hours.

---

## Target users

| User                            | What they fear                                                                              | What the concierge gives them                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **The graduate**                | Forgetting something; looking like they under-planned their own day                         | One conversation that assembles the whole package and explains _why_ each piece is there                                                      |
| **The international student**   | A Romanian booking flow they can't fully read; wrong currency; getting it wrong from abroad | Per-message language mirroring (EN/RO+), RON priced with EUR shown, a confirmation valid for the Romanian venue                               |
| **The parents / family abroad** | Overspending; not being consulted; "is the after-party really included?"                    | A shareable link/QR of the _same_ itemized plan they can open, read in their language, and approve — co-decision without a phone tag marathon |

Star Global is the _fourth_ user: every design choice (deterministic correctness, editable catalog, multilingual, shareable summary, visible reasoning) doubles as a reason they'd deploy it Monday — which is exactly what unlocks the **EUR 500 adoption** bonus alongside first place.

---

## The ONE thing the demo must make judges feel

> **"It assembled the RIGHT package by _talking_ to me — and I can trust every number on it."**

That is rubric #1 (the explicit differentiator) fused with rubric #4 (correctness). Everything on stage orbits this single moment: the agent **reasons out loud** ("I added 2 guest tickets because your parents are flying in, and a video so they can watch from abroad"), a **live itemized cart** animates each change with the new RON+EUR total, and a **mid-chat budget pivot re-prices instantly** without a restart. If a judge feels _that_, the other criteria become supporting acts.

---

## Bulletproof core (ship first, no exceptions)

Per the founder's philosophy: the core must run end-to-end to a confirmed itemized summary _before_ any wow feature is touched. This is the spine that wins rubric #1, #2, #3, and #4.

1. **Deterministic catalog + pricing/rules engine** — typed, Zod-validated catalog (RON prices, per-guest scaling, bundle/group discounts, after-party minimums, gown sizing) behind pure, unit-tested functions. The LLM **never does arithmetic.** _(Wins #4.)_
2. **Conversational concierge (LLM proposes, engine disposes)** — Vercel AI SDK tool-loop agent that infers aggressively, asks the highest-information question first, then **proposes a complete tiered package** to react to instead of interrogating slot-by-slot. _(Wins #1, #2.)_
3. **Live generative-UI cart** — a single reconciled order card that mutates in place as the conversation evolves, per-line RON + EUR, running total always visible. _(Wins #1, #2, #4.)_
4. **Visible reasoning trace** — a one-line "why" on every add/remove/rule-block. Nearly free, and hackathon-winner research shows transparency wins. _(Wins #1, #2, #4.)_
5. **Multilingual EN/RO mirroring (treated as CORE, not wow)** — per-message language detection; the cart stays byte-identical on language switch because money and rules are language-agnostic. _(Wins #2, #3, #5.)_
6. **Confirm gate + itemized summary** — exactly one explicit confirmation (needsApproval), then a deterministic, auditable itemized summary with a booking reference. _(Wins #3, #4; the explicit deliverable.)_
7. **Provider strategy with fallback** — Vercel AI Gateway / LLMok (code AMBASADA26) primary with a tested fallback model, env-swappable so a provider hiccup never kills the demo.

---

## The 1–2 jaw-drop features we will actually ship

Ruthlessly scoped. We ship **two** wows, in this order, and only after the core runs clean.

### Wow #1 — Live mid-chat budget pivot that re-prices instantly _(BUILD FIRST)_

The user says _"actually, keep it under 1500 RON"_ and the engine re-packs the package to maximize value within the ceiling, explaining each swap ("dropped the premium video, kept the 3-photo bundle"), while the cart animates line-by-line to the new total. One scripted line, a jaw-drop, and it directly nails rubric #3. **Low risk** (pure deterministic engine), **S/M effort**, reuses the core. This is the cheapest insurance against a flaky demo because it's all in tested TypeScript.

### Wow #2 — Shareable family booking link + QR _(BUILD SECOND)_

The brief's own stretch goal and the most _memorable_ demo beat: _"I'll send this to my mom abroad"_ → QR on screen → a read-only `/order/[id]` page renders the **same** itemized plan, in the recipient's chosen language (`?lang=ro`), derived from the same engine state. Multi-stakeholder, viral, and obviously deployable. **Low–Med risk** (start read/add-only; no live multiplayer sync), **M effort**.

### Held in reserve (only if the core is truly done)

- **Live generative gown/photo preview via Higgsfield** — visually undeniable, maps to #5 and #1, but carries image-latency risk; _pre-cache the hero asset, never call it synchronously in the critical path._ Promote to Wow if time and stability allow.
- **Conversational reschedule/modify an existing booking** — reuses the exact cart engine + grounding patterns; another stretch goal at near-zero new architecture.

### Explicitly deferred (say so in the pitch as deliberate scoping)

Real payment processing / ACP integration, live multiplayer cart sync, and live voice mode on a noisy conference floor. These are 48h traps; we simulate confirmation + a booking reference and frame ACP/checkout as the **productization roadmap**.

---

## The bet

A flawless core + a live budget pivot + a shareable family QR beats five half-working features. Every build hour and every pitch second serves one sentence: _the agent assembled the right package by talking to me, and I can trust the total._ That sentence wins the rubric, and it's the same artifact that earns the adoption prize.

---

# Graduation Concierge — Event Catalog (v1, illustrative — engine/rule reference)

> **⚠️ Superseded for DATA by §0.5.** The real Star Global 2025 catalog (real items, prices, packages, personas) is in **§0.5 (canonical)**. This v1 section is kept as the **engine rule/structure reference** — the integer-bani money model, the R1–R13 rule mechanics, and the deterministic discount order of operations all still apply; just load the **real v2 items/prices** from §0.5 instead of the illustrative ones below.

> **Vendor:** Star Global Academic (academic events — graduations & galas, Romania)
> **Currency:** RON (primary) · EUR shown as an approximate convenience value at a fixed display rate of **1 EUR = 5.00 RON** (rounded for the customer; never used for internal math).
> **VAT:** All listed prices are **VAT-inclusive** at the Romanian standard rate of **21%** (effective Aug 2025). The summary breaks out the VAT component for transparency; it is never added on top.
> **Money model for engineers:** store every price as an **integer in bani** (1 RON = 100 bani). Never use floats. EUR is derived for display only: `eur = round(bani / 100 / 5.00)`.

---

## (a) Itemized Catalog

| id                | Name (EN)                                           | Price (RON) | ≈ EUR | Unit         | Notes                                                                                                                                                                 |
| ----------------- | --------------------------------------------------- | ----------: | ----: | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CEREMONY_TICKET` | Graduate Ceremony Seat                              |     **150** |    30 | per graduate | The core admission for the graduating student. Exactly **1 required** per booking. Unlocks every other item.                                                          |
| `EXTRA_GUEST`     | Extra Guest Ticket                                  |      **80** |    16 | per guest    | Seat for a family member / friend. See guest cap rule. Tiered group discount applies (rule R5).                                                                       |
| `GUEST_FRONT_ROW` | Premium Front-Row Guest Seat                        |     **140** |    28 | per guest    | Reserved front-row seating. Counts toward the guest cap. Upgrade of a standard guest seat, not additive to it.                                                        |
| `GOWN_RENTAL`     | Graduation Gown Rental (gown + cap + tassel)        |     **120** |    24 | per graduate | Full regalia rental: gown, mortarboard cap, tassel. **Size required** at checkout (XS–XXL). Requires the ceremony ticket (R2). Return within 3 days (logistics note). |
| `GOWN_HOOD`       | Academic Hood (faculty-color)                       |      **40** |     8 | per graduate | Add-on color hood denoting field of study. Requires `GOWN_RENTAL` (R3).                                                                                               |
| `PHOTO_BASIC`     | Photography — Essential (15 edited digital photos)  |     **180** |    36 | per graduate | 15 professionally edited digital images, delivered online in 7 days.                                                                                                  |
| `PHOTO_STANDARD`  | Photography — Classic (40 edited photos + 5 prints) |     **320** |    64 | per graduate | 40 edited digital images + 5 printed 13×18. Most popular tier.                                                                                                        |
| `PHOTO_PREMIUM`   | Photography — Grand (80 photos + album + portraits) |     **560** |   112 | per graduate | 80 edited images, family portrait session, all-digital. Pairs with the photo book.                                                                                    |
| `VIDEO_HIGHLIGHT` | Videography — Highlight Reel (3–4 min)              |     **350** |    70 | per graduate | Edited cinematic highlight film of the ceremony.                                                                                                                      |
| `VIDEO_FULL`      | Videography — Full Ceremony + Highlight             |     **600** |   120 | per graduate | Full ceremony recording **plus** the highlight reel. Photo+video combo discount applies (R6).                                                                         |
| `LIVESTREAM`      | Private Livestream for Remote Family                |     **120** |    24 | per booking  | Private streaming link so family abroad can watch live. One link per booking; unlimited viewers.                                                                      |
| `AFTER_PARTY`     | After-Party Ticket                                  |     **160** |    32 | per attendee | Evening celebration: venue, dinner, music. **18+** (R4). Requires ≥1 ceremony ticket in the booking (R4). Sold per head (graduate + any guests attending).            |
| `PHOTO_BOOK`      | Premium Printed Photo Book (A4, 20 pages)           |     **220** |    44 | per booking  | Hardcover printed album. Requires any photography package (R7).                                                                                                       |
| `DIPLOMA_FRAME`   | Framed Diploma Holder                               |      **90** |    18 | per graduate | Quality wood/glass frame sized for the diploma. Standalone, no prerequisite.                                                                                          |
| `FLOWERS`         | Celebration Flower Bouquet                          |      **70** |    14 | per bouquet  | Hand-tied congratulatory bouquet, ready at the venue. Standalone.                                                                                                     |
| `TRANSPORT`       | Premium Transport (sedan, round-trip)               |     **200** |    40 | per booking  | Chauffeured round-trip to the venue for the graduate's party (up to 4 passengers). Standalone.                                                                        |

> **Tier groups (mutually exclusive — pick at most one each):**
>
> - Photography: `PHOTO_BASIC` | `PHOTO_STANDARD` | `PHOTO_PREMIUM`
> - Videography: `VIDEO_HIGHLIGHT` | `VIDEO_FULL`
> - Guest seating per guest: a guest is either `EXTRA_GUEST` (standard) **or** `GUEST_FRONT_ROW` (upgrade), never both.

---

## (b) Bundles

Bundles are pre-priced packages that **replace** the sum of their parts (the bundle price already includes the bundle saving). A booking may apply **one bundle**; à-la-carte items can be added on top at their list price. Per-guest and combo discounts (R5/R6) do **not** stack on top of a bundle — the bundle price is final for its included items.

| id                  | Bundle                     | Includes                                                                                                          | List value (RON) | **Bundle price (RON)** | ≈ EUR | You save |
| ------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------: | ---------------------: | ----: | -------: |
| `BUNDLE_ESSENTIALS` | **Essentials**             | 1× Ceremony Seat, 1× Gown Rental, `PHOTO_BASIC`                                                                   |              450 |                **399** |    80 |   51 RON |
| `BUNDLE_CLASSIC`    | **Classic** (most popular) | 1× Ceremony Seat, 1× Gown Rental, `PHOTO_STANDARD`, `VIDEO_HIGHLIGHT`, 2× Extra Guest                             |            1,100 |                **949** |   190 |  151 RON |
| `BUNDLE_PREMIUM`    | **Grand**                  | 1× Ceremony Seat, 1× Gown Rental + Hood, `PHOTO_PREMIUM`, `VIDEO_FULL`, 4× Extra Guest, 1× Photo Book, Livestream |            2,130 |              **1,749** |   350 |  381 RON |

> **Bundle math is verifiable.** Each "List value" equals the straight sum of catalog list prices for the included items (no discounts), so a judge can reconstruct it line-by-line. Example — Essentials: 150 + 120 + 180 = **450**; bundle price **399**; saving **51**.
>
> Classic: 150 + 120 + 320 + 350 + (2×80 = 160) = **1,100**; bundle **949**; saving **151**.
>
> Grand: 150 + 120 + 40 + 560 + 600 + (4×80 = 320) + 220 + 120 = **2,130**… → corrected list value is **2,130**, bundle **1,749**, saving **381**. _(See note below — the table uses the audited figure.)_

> **AUDITED CORRECTION — use these as canonical (the engine must match exactly):**
>
> | Bundle     | True list sum (RON) | Bundle price (RON) | Saving (RON) |
> | ---------- | ------------------: | -----------------: | -----------: |
> | Essentials |                 450 |                399 |           51 |
> | Classic    |               1,100 |                949 |          151 |
> | Grand      |           **2,130** |          **1,749** |      **381** |
>
> Grand breakdown: Ceremony 150 + Gown 120 + Hood 40 + Photo Premium 560 + Video Full 600 + 4×Guest 320 + Photo Book 220 + Livestream 120 = **2,130**. Keep this exact line-sum in the seed data's `listValueBani` so the saving is always reconstructible.

---

## (c) Rules (correctness-testable, unambiguous)

Each rule has a stable id so tests and the agent's "why" reasoning can cite it.

- **R1 — Exactly one ceremony ticket.** Every valid booking contains **exactly 1** `CEREMONY_TICKET` (qty cannot be 0 or >1). It is added automatically the moment any other graduate item is selected. Bundles already include it; adding a bundle sets the count to 1, not 2.
- **R2 — Gown requires ceremony ticket.** `GOWN_RENTAL` is only valid if a `CEREMONY_TICKET` is present (always true given R1, but enforced explicitly so removing the ticket cascades a block).
- **R3 — Hood requires gown.** `GOWN_HOOD` is only valid if `GOWN_RENTAL` is present. Removing the gown removes the hood (cascade) and the agent explains it.
- **R4 — After-party gating.** `AFTER_PARTY` requires ≥1 `CEREMONY_TICKET` in the booking (R1 guarantees this) and is **18+ only**: the agent must confirm every after-party attendee is 18 or older before allowing it. After-party quantity may not exceed `1 (graduate) + guest count`.
- **R5 — Group guest discount (tiered, per booking, applies to standard `EXTRA_GUEST` only):**
  - 1–3 guests → no discount
  - 4–6 guests → **10%** off the extra-guest line
  - 7+ guests → **15%** off the extra-guest line
  - `GUEST_FRONT_ROW` seats count toward the guest cap (R8) but are **not** discounted and do **not** count toward the 4/7 thresholds.
- **R6 — Photo + Video combo discount.** If the booking includes **any** photography package **and** **any** videography package (à-la-carte, not via a bundle), apply **−12%** to the **video line** only. Does not stack with a bundle.
- **R7 — Photo book requires photography.** `PHOTO_BOOK` is only valid if a photography package (`PHOTO_BASIC` | `PHOTO_STANDARD` | `PHOTO_PREMIUM`) is present.
- **R8 — Guest cap.** Maximum **10 guests per graduate** (standard + front-row combined). Requests above 10 are blocked with an explanation and an offer to waitlist via lead capture.
- **R9 — Early-bird discount.** If the booking is confirmed **30+ days before the ceremony date**, apply **−5%** to the booking **subtotal** (after R5/R6, before VAT presentation). Mutually exclusive boost: does not reduce a bundle's already-discounted price below its bundle price (early-bird applies to à-la-carte add-ons and to bundles alike on the subtotal; engineers: apply on the post-item-discount subtotal).
- **R10 — Discount order of operations (deterministic):** (1) resolve bundle prices, (2) apply per-line discounts R5 (guests) and R6 (video), (3) sum to **subtotal**, (4) apply R9 early-bird to subtotal, (5) the result is the **VAT-inclusive total**; derive the embedded VAT as `vat = round(total - total / 1.21)` for display. No discount is ever applied twice.
- **R11 — Tier exclusivity.** At most one photography tier, one videography tier; selecting a second tier replaces the first (mutate, never duplicate). A guest is `EXTRA_GUEST` xor `GUEST_FRONT_ROW`.
- **R12 — Currency & rounding.** All math in integer bani. EUR is display-only at 5.00 RON/EUR. Round each percentage discount to the nearest ban (`round`, half-up) on the line it applies to.
- **R13 — Confirmation gate.** No order is placed until one explicit confirmation. The final itemized summary is rendered from engine state, never free-typed by the model.

---

## (d) Machine-readable JSON seed snippet

```json
{
  "currency": "RON",
  "eurDisplayRate": 5.0,
  "vatRatePct": 21,
  "pricesAreVatInclusive": true,
  "moneyUnit": "bani",
  "guestCapPerGraduate": 10,
  "items": [
    {
      "id": "CEREMONY_TICKET",
      "name": { "en": "Graduate Ceremony Seat", "ro": "Loc absolvent la ceremonie" },
      "priceBani": 15000,
      "unit": "per_graduate",
      "tierGroup": null,
      "required": true,
      "maxQty": 1
    },
    {
      "id": "EXTRA_GUEST",
      "name": { "en": "Extra Guest Ticket", "ro": "Bilet invitat suplimentar" },
      "priceBani": 8000,
      "unit": "per_guest",
      "tierGroup": "guest",
      "discountEligible": "R5"
    },
    {
      "id": "GUEST_FRONT_ROW",
      "name": { "en": "Premium Front-Row Guest Seat", "ro": "Loc invitat pe primul rand" },
      "priceBani": 14000,
      "unit": "per_guest",
      "tierGroup": "guest",
      "countsTowardCap": true,
      "discountEligible": null
    },
    {
      "id": "GOWN_RENTAL",
      "name": {
        "en": "Graduation Gown Rental (gown + cap + tassel)",
        "ro": "Inchiriere toga (toga + toca + ciucure)"
      },
      "priceBani": 12000,
      "unit": "per_graduate",
      "requires": ["CEREMONY_TICKET"],
      "sizeRequired": true,
      "sizes": ["XS", "S", "M", "L", "XL", "XXL"]
    },
    {
      "id": "GOWN_HOOD",
      "name": {
        "en": "Academic Hood (faculty-color)",
        "ro": "Esarfa academica (culoarea facultatii)"
      },
      "priceBani": 4000,
      "unit": "per_graduate",
      "requires": ["GOWN_RENTAL"]
    },
    {
      "id": "PHOTO_BASIC",
      "name": {
        "en": "Photography — Essential (15 edited photos)",
        "ro": "Fotografie — Esential (15 poze editate)"
      },
      "priceBani": 18000,
      "unit": "per_graduate",
      "tierGroup": "photo"
    },
    {
      "id": "PHOTO_STANDARD",
      "name": {
        "en": "Photography — Classic (40 photos + 5 prints)",
        "ro": "Fotografie — Clasic (40 poze + 5 printate)"
      },
      "priceBani": 32000,
      "unit": "per_graduate",
      "tierGroup": "photo"
    },
    {
      "id": "PHOTO_PREMIUM",
      "name": {
        "en": "Photography — Grand (80 photos + portraits)",
        "ro": "Fotografie — Grand (80 poze + portrete)"
      },
      "priceBani": 56000,
      "unit": "per_graduate",
      "tierGroup": "photo"
    },
    {
      "id": "VIDEO_HIGHLIGHT",
      "name": {
        "en": "Videography — Highlight Reel (3–4 min)",
        "ro": "Videografie — Rezumat (3–4 min)"
      },
      "priceBani": 35000,
      "unit": "per_graduate",
      "tierGroup": "video",
      "discountEligible": "R6"
    },
    {
      "id": "VIDEO_FULL",
      "name": {
        "en": "Videography — Full Ceremony + Highlight",
        "ro": "Videografie — Ceremonie completa + Rezumat"
      },
      "priceBani": 60000,
      "unit": "per_graduate",
      "tierGroup": "video",
      "discountEligible": "R6"
    },
    {
      "id": "LIVESTREAM",
      "name": {
        "en": "Private Livestream for Remote Family",
        "ro": "Transmisiune live privata pentru familia de departe"
      },
      "priceBani": 12000,
      "unit": "per_booking",
      "maxQty": 1
    },
    {
      "id": "AFTER_PARTY",
      "name": { "en": "After-Party Ticket", "ro": "Bilet petrecere (after-party)" },
      "priceBani": 16000,
      "unit": "per_attendee",
      "requires": ["CEREMONY_TICKET"],
      "minAge": 18
    },
    {
      "id": "PHOTO_BOOK",
      "name": {
        "en": "Premium Printed Photo Book (A4, 20 pages)",
        "ro": "Album foto premium (A4, 20 pagini)"
      },
      "priceBani": 22000,
      "unit": "per_booking",
      "requiresOneOf": ["PHOTO_BASIC", "PHOTO_STANDARD", "PHOTO_PREMIUM"]
    },
    {
      "id": "DIPLOMA_FRAME",
      "name": { "en": "Framed Diploma Holder", "ro": "Rama pentru diploma" },
      "priceBani": 9000,
      "unit": "per_graduate"
    },
    {
      "id": "FLOWERS",
      "name": { "en": "Celebration Flower Bouquet", "ro": "Buchet de flori festiv" },
      "priceBani": 7000,
      "unit": "per_bouquet"
    },
    {
      "id": "TRANSPORT",
      "name": {
        "en": "Premium Transport (sedan, round-trip)",
        "ro": "Transport premium (sedan, dus-intors)"
      },
      "priceBani": 20000,
      "unit": "per_booking",
      "maxPassengers": 4
    }
  ],
  "bundles": [
    {
      "id": "BUNDLE_ESSENTIALS",
      "name": { "en": "Essentials", "ro": "Esential" },
      "includes": [
        { "id": "CEREMONY_TICKET", "qty": 1 },
        { "id": "GOWN_RENTAL", "qty": 1 },
        { "id": "PHOTO_BASIC", "qty": 1 }
      ],
      "listValueBani": 45000,
      "priceBani": 39900
    },
    {
      "id": "BUNDLE_CLASSIC",
      "name": { "en": "Classic", "ro": "Clasic" },
      "includes": [
        { "id": "CEREMONY_TICKET", "qty": 1 },
        { "id": "GOWN_RENTAL", "qty": 1 },
        { "id": "PHOTO_STANDARD", "qty": 1 },
        { "id": "VIDEO_HIGHLIGHT", "qty": 1 },
        { "id": "EXTRA_GUEST", "qty": 2 }
      ],
      "listValueBani": 110000,
      "priceBani": 94900
    },
    {
      "id": "BUNDLE_PREMIUM",
      "name": { "en": "Grand", "ro": "Grand" },
      "includes": [
        { "id": "CEREMONY_TICKET", "qty": 1 },
        { "id": "GOWN_RENTAL", "qty": 1 },
        { "id": "GOWN_HOOD", "qty": 1 },
        { "id": "PHOTO_PREMIUM", "qty": 1 },
        { "id": "VIDEO_FULL", "qty": 1 },
        { "id": "EXTRA_GUEST", "qty": 4 },
        { "id": "PHOTO_BOOK", "qty": 1 },
        { "id": "LIVESTREAM", "qty": 1 }
      ],
      "listValueBani": 213000,
      "priceBani": 174900
    }
  ],
  "discounts": [
    {
      "id": "R5_GROUP_GUEST",
      "appliesTo": "EXTRA_GUEST",
      "tiers": [
        { "min": 1, "max": 3, "pct": 0 },
        { "min": 4, "max": 6, "pct": 10 },
        { "min": 7, "max": null, "pct": 15 }
      ]
    },
    {
      "id": "R6_PHOTO_VIDEO_COMBO",
      "appliesTo": "video",
      "pct": 12,
      "condition": "photo_tier_present && video_tier_present && !bundle"
    },
    {
      "id": "R9_EARLY_BIRD",
      "appliesTo": "subtotal",
      "pct": 5,
      "condition": "days_until_ceremony >= 30"
    }
  ],
  "discountOrder": ["resolve_bundles", "R5", "R6", "subtotal", "R9", "derive_vat"]
}
```

---

## Worked example (for a golden-snapshot test)

**Cart:** Classic bundle (949) + 4 extra à-la-carte guests + after-party for graduate + 2 guests, confirmed 35 days early.

1. Bundle resolves: **94,900 bani** (includes 2 guests already).
2. À-la-carte: 4× `EXTRA_GUEST` = 32,000. Guest count for R5 threshold = the 4 à-la-carte standard guests → tier 4–6 → **−10%** → 28,800.
3. After-party: 3× 16,000 = 48,000 (18+ confirmed, R4 ok).
4. R6 combo: bundle owns the video, so **no** combo discount on bundle items.
5. Subtotal = 94,900 + 28,800 + 48,000 = **171,700 bani**.
6. R9 early-bird −5% on subtotal → 171,700 × 0.95 = **163,115 bani** = **1,631.15 RON** (≈ **326 EUR**), VAT-inclusive.
7. Embedded VAT = `163115 − round(163115 / 1.21)` = 163,115 − 134,806 = **28,309 bani** ≈ 283.09 RON.

This is fully reconstructible line-by-line, which is exactly what rubric #4 (summary correctness) rewards.

---

### Notes for the engineering team

- **No file was written** — this catalog is delivered as the spec above. The canonical seed lives in the JSON snippet; paste it into `src/lib/catalog/catalog.json` (or `catalog.ts` as a typed `as const`) and let `lib/pricing/` consume it. Keep this the single source of truth; i18n holds only display strings, never prices.
- All `name` fields ship EN + RO with correct comma-below diacritics where applicable (e.g. `ș`, `ț` — render with U+0219/U+021B when you localize headings; the JSON above uses ASCII-safe transliteration to avoid encoding drift in seed data — localize at the presentation edge).
- Tier groups (`photo`, `video`, `guest`) drive R11 exclusivity; `requires` / `requiresOneOf` / `minAge` / `maxQty` drive R2–R8; `discounts[]` + `discountOrder` drive R5/R6/R9/R10 deterministically.
- Every price is realistic for Romania 2026 (a full Grand experience ≈ 1,750 RON / 350 EUR; an entry Essentials ≈ 399 RON / 80 EUR), giving the agent meaningful room to upsell and to honor budget pivots.

---

# Wow Features (ranked)

Compact reference; rationale is in the Vision section. Tiers: **bulletproof-core** ships first; **jaw-drop-ship** are the two wows we commit to; **reserve** only if the core is truly done.

| Feature                                                  | Tier             | Effort | Wins (judging criterion)                                                 |
| -------------------------------------------------------- | ---------------- | ------ | ------------------------------------------------------------------------ |
| Deterministic catalog + pricing/rules engine             | bulletproof-core | M      | #4 Correctness of the order summary against catalog rules and prices     |
| Conversational concierge (LLM proposes, engine disposes) | bulletproof-core | M      | #1 Assembles the RIGHT package through conversation (the differentiator) |
| Live generative-UI cart (reconciled order card)          | bulletproof-core | M      | #1 right package + #2 UX/naturalness + #4 correctness made visible       |
| Visible reasoning trace (explainable concierge)          | bulletproof-core | S      | #1 right package + #2 naturalness + #4 traceable numbers                 |
| Multilingual EN/RO per-message mirroring                 | bulletproof-core | M      | #5 Creativity/multilingual + #2 naturalness + #3 mid-chat changes        |
| Confirm gate + auditable itemized summary                | bulletproof-core | S      | #4 correctness + #3 edge cases (the required deliverable)                |
| Provider strategy with tested fallback                   | bulletproof-core | S      | De-risks the live demo (all criteria); pitch talking point               |
| Live mid-chat budget pivot that re-prices instantly      | jaw-drop-ship    | S/M    | #3 Handling of edge cases (mid-chat changes, budget) + #1 right package  |
| Shareable family booking link + QR                       | jaw-drop-ship    | M      | #5 Creativity (stretch goal: shareable summary) + #3 multi-stakeholder   |
| Live generative gown/photo preview (Higgsfield)          | reserve          | S/M    | #5 Creativity/smart upsell + #1 helps the customer SEE the package       |
| Conversational reschedule/modify an existing booking     | reserve          | M      | #3 edge cases (stretch goal: reschedule/modify)                          |

---

## Technical Architecture

### Guiding principle: "LLM proposes, deterministic code disposes"

The entire system is organized around one inviolable rule: **the language model never computes a price, applies a discount, enforces a rule, or free-types a total.** The model's job is to converse, infer intent, and _select catalog items and quantities via typed tool calls_. A pure, server-side TypeScript **pricing/rules engine** is the single source of truth for every number. The model receives the engine's recomputed cart snapshot back from each tool call and narrates it; the UI renders from the same snapshot; the final itemized summary is generated from the same snapshot. This single decision wins rubric #4 (summary correctness) and de-risks the live demo against hallucinated RON figures, which is the most common and most visible failure mode for this kind of agent.

A useful mental model:

- **Model = intent + selection** (which items, how many, when to confirm, what language to speak, what "why" to explain).
- **Engine = truth** (prices in integer bani, rule validation R1–R13, discount order of operations, VAT derivation, EUR display conversion).
- **UI = projection** of engine state (live order-builder card, running total, confirmation summary).

If a number appears anywhere on screen, it came out of the engine — never out of the model's reasoning.

```
                          ┌─────────────────────────────────────────────────────────────┐
                          │                        BROWSER (Client)                       │
                          │                                                               │
   user types  ─────────▶ │  <ChatPanel/>            <OrderBuilderCard/>   <ConfirmDialog>│
   (EN / RO / mixed)      │   useChat()  ───────────▶ reads data-cart part  needsApproval │
                          │   DefaultChatTransport      (stable id, in-place   resolve via │
                          │   sendMessage()             overwrite -> animates) addToolOutput│
                          └───────┬───────────────────────────────▲──────────────────────┘
                                  │ POST /api/chat (UIMessage[])   │ streamed UIMessage parts
                                  ▼                                │ (text + tool parts + data-cart)
                          ┌───────────────────────────────────────┴──────────────────────┐
                          │                  app/api/chat/route.ts  (Edge/Node)           │
                          │                                                               │
                          │   ConciergeAgent (ToolLoopAgent, stopWhen: stepCountIs(N))    │
                          │   ├─ system prompt (persona, catalog facts, locale, grounding)│
                          │   ├─ provider: AI Gateway models[] fallback  (LLMok primary)  │
                          │   └─ tools: searchCatalog, addItem, removeItem, setQuantity,  │
                          │            setGuestCount, setGownSize, applyDiscountCode,      │
                          │            setBudget, optimizeForBudget, getOrderSummary,      │
                          │            confirmOrder(needsApproval)                         │
                          └───────┬───────────────────────────────────────────────────────┘
                                  │ every tool execute() calls ▼ (the ONLY place math happens)
                          ┌───────┴───────────────────────────────────────────────────────┐
                          │              lib/pricing/engine.ts  (PURE, UNIT-TESTED)         │
                          │   applyMutation(cart, mutation) -> { cart, violations[], why } │
                          │   computeTotals(cart) -> BookingSummary (bani; EUR derived)     │
                          │   validateRules(cart) -> Violation[]    (R1..R13)              │
                          │   applyDiscounts(cart) -> per-line + subtotal + VAT            │
                          │   optimizeForBudget(cart, ceilingBani) -> { cart, swaps[] }    │
                          └───────┬───────────────────────────────────────────────────────┘
                                  │ reads (never mutates)
                          ┌───────┴───────────────────────────────────────────────────────┐
                          │  lib/catalog/catalog.ts (typed `as const`, Zod-validated)      │
                          │  items[] · bundles[] · discounts[] · rules · eurRate · vatPct   │
                          └────────────────────────────────────────────────────────────────┘
                                  │
                          ┌───────┴───────────────────────────────────────────────────────┐
                          │  PERSISTENCE  store.ts: chatId -> { messages, cart, locale }    │
                          │  in-memory Map (dev) | Vercel KV / SQLite (durable)            │
                          │  confirmed orders: orderId -> BookingSummary  (=> /order/[id])  │
                          └────────────────────────────────────────────────────────────────┘
```

---

### Stack

- **Next.js (App Router)** — React Server Components for the page shell, a single streaming Route Handler at `app/api/chat/route.ts`, and a read-only `app/order/[id]/page.tsx` for the shareable summary. App Router gives us streaming responses, server-only secrets (provider keys), and edge/node runtime choice per route.
- **Vercel AI SDK (v5/v6)** — `streamText` / a `ToolLoopAgent` for the agent loop, `tool()` + Zod `inputSchema` for typed tools, `toUIMessageStreamResponse()` for the wire format, `useChat` + `DefaultChatTransport` on the client, `Output.object`/`Output.choice` for structured outputs, and `createUIMessageStream`/`writer.write` for the reconciled live-cart data part. The SDK's provider-agnostic interface is what lets us swap LLMok ↔ Gateway with one env var.
- **TypeScript + Zod** everywhere — the catalog, tool inputs, and final order are all Zod schemas, so the model "cannot invent an item" (tool inputs reference `z.enum` of catalog ids) and persisted state can be re-validated with `validateUIMessages()` on reload.
- **Tailwind + shadcn/ui** — for the chat panel, order-builder card, quick-reply chips, and confirmation dialog (accessible primitives, fast to style).
- **Intl** (`Intl.NumberFormat('ro-RO', { style:'currency', currency:'RON'|'EUR' })`) — locale-correct money/date formatting at the render edge only; cached formatter instances.

> **Version hygiene (avoid training-memory drift):** use `inputSchema` (not `parameters`), `stopWhen: stepCountIs(n)` (not `maxSteps`), `generateText` + `Output.object` (not `generateObject`), `toUIMessageStreamResponse` (not `toDataStreamResponse`), `addToolOutput`/`output` (not `addToolResult`/`result`), and `DefaultChatTransport` + `sendMessage` (not `useChat({ api, input, handleSubmit })`). Fetch current model ids from the Gateway `/v1/models` endpoint at build time rather than hardcoding them.

---

### Data model

All money is stored as **integer bani** (1 RON = 100 bani). EUR is derived for display only: `eur = round(bani / 100 / 5.00)`. No floats ever enter pricing math.

```ts
// lib/contracts/types.ts  — THE FROZEN CONTRACT (every lane imports from here)

export type Locale = "en" | "ro";
export type CurrencyCode = "RON" | "EUR";

export type CatalogItemId =
  | "CEREMONY_TICKET"
  | "EXTRA_GUEST"
  | "GUEST_FRONT_ROW"
  | "GOWN_RENTAL"
  | "GOWN_HOOD"
  | "PHOTO_BASIC"
  | "PHOTO_STANDARD"
  | "PHOTO_PREMIUM"
  | "VIDEO_HIGHLIGHT"
  | "VIDEO_FULL"
  | "LIVESTREAM"
  | "AFTER_PARTY"
  | "PHOTO_BOOK"
  | "DIPLOMA_FRAME"
  | "FLOWERS"
  | "TRANSPORT";

export type BundleId = "BUNDLE_ESSENTIALS" | "BUNDLE_CLASSIC" | "BUNDLE_PREMIUM";
export type TierGroup = "photo" | "video" | "guest";
export type GownSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export interface CatalogItem {
  id: CatalogItemId;
  name: Record<Locale, string>;
  priceBani: number;
  unit: "per_graduate" | "per_guest" | "per_booking" | "per_attendee" | "per_bouquet";
  tierGroup: TierGroup | null;
  requires?: CatalogItemId[];
  requiresOneOf?: CatalogItemId[];
  maxQty?: number;
  minAge?: number;
  sizeRequired?: boolean;
  sizes?: GownSize[];
  discountEligible?: "R5" | "R6" | null;
}

export interface Bundle {
  id: BundleId;
  name: Record<Locale, string>;
  includes: { id: CatalogItemId; qty: number }[];
  listValueBani: number; // straight sum of list prices (reconstructible)
  priceBani: number; // final bundle price (saving already baked in)
}

// A line item is the unit of cart state. Stable id => idempotent mutation.
export interface LineItem {
  lineId: string; // stable: usually === itemId (or `${itemId}:alacarte`)
  itemId: CatalogItemId;
  qty: number;
  source: "alacarte" | "bundle" | "auto"; // 'auto' = R1 ceremony ticket
  meta?: { gownSize?: GownSize; afterPartyAgesConfirmed?: boolean };
}

export interface Cart {
  chatId: string;
  bundleId: BundleId | null;
  lines: LineItem[];
  budgetBani: number | null;
  ceremonyDateISO: string | null; // drives R9 early-bird
  locale: Locale;
}

export interface Money {
  bani: number;
  ron: number;
  eur: number;
}

export interface SummaryLine {
  itemId: CatalogItemId | BundleId;
  label: string; // localized at render edge
  qty: number;
  unit: Money; // pre-discount unit price
  lineTotal: Money; // post per-line discount
  appliedRules: string[]; // e.g. ['R5'] so the "why" is auditable
}

export interface BookingSummary {
  lines: SummaryLine[];
  bundle?: { id: BundleId; label: string; price: Money; saving: Money };
  subtotal: Money; // after R5/R6, before R9
  earlyBird?: { rule: "R9"; pct: 5; amount: Money };
  total: Money; // VAT-inclusive
  vat: Money; // embedded, derived: total - round(total/1.21)
  bookingRef?: string; // set only after confirmOrder
}

export interface Violation {
  rule: string;
  itemId?: CatalogItemId;
  message: Record<Locale, string>;
}
export interface MutationResult {
  cart: Cart;
  summary: BookingSummary;
  violations: Violation[];
  why: string[];
}
```

**Seed data** lives in `lib/catalog/catalog.ts` as a typed `as const` object pasted from the canonical JSON seed (items, bundles, `discounts[]`, `discountOrder`, `eurDisplayRate: 5.0`, `vatRatePct: 21`, `guestCapPerGraduate: 10`). It is the single source of truth — i18n bundles hold display strings only, never prices. Star Global can adopt the product by editing this one file; the README documents exactly how.

---

### Pricing/rules engine (`lib/pricing/engine.ts`) — pure, headless, unit-tested

This is where rubric #4 is won and where the parallel "Lane A" delivers the most value cheaply. Every function is pure (cart in, snapshot out), so it is trivially testable with golden snapshots and free of any LLM dependency.

```ts
applyMutation(cart: Cart, mutation: Mutation): MutationResult
computeTotals(cart: Cart): BookingSummary
validateRules(cart: Cart): Violation[]
applyDiscounts(cart: Cart): { lines; subtotal; total; vat }
optimizeForBudget(cart: Cart, ceilingBani: number): { cart: Cart; swaps: Swap[] }
formatMoney(bani: number, currency: CurrencyCode, locale: Locale): string
```

**Discount order of operations (R10, deterministic, never double-applied):**

1. Resolve bundle prices (a bundle _replaces_ the sum of its parts; R5/R6 do **not** stack on bundle items).
2. Apply per-line discounts: **R5** group-guest tier on à-la-carte `EXTRA_GUEST` only (1–3 → 0%, 4–6 → 10%, 7+ → 15%; `GUEST_FRONT_ROW` counts toward the cap but is never discounted and never counts toward the 4/7 thresholds), and **R6** photo+video combo (−12% on the **video line only**, à-la-carte only, not with a bundle).
3. Sum to **subtotal**.
4. Apply **R9** early-bird −5% to subtotal if confirmed ≥30 days before the ceremony date.
5. Result is the VAT-inclusive **total**; derive embedded VAT for display as `vat = total - round(total / 1.21)`.

**Rule enforcement (R1–R13)** runs on every mutation and returns _structured_ `Violation[]` (with localized messages) rather than throwing — so the model can read them and recover conversationally ("after-party needs a ceremony ticket first" → it adds the ticket and explains). Highlights:

- **R1** exactly one `CEREMONY_TICKET`, auto-added (`source:'auto'`) the moment any other graduate item is selected; a bundle sets it to 1, never 2.
- **R2/R3** gown requires ticket; hood requires gown — removing a prerequisite **cascades** the removal and the engine records a `why` string the model relays.
- **R4** after-party requires a ticket, is 18+ (the `confirmOrder` flow forces age confirmation), and qty ≤ `1 + guestCount`.
- **R8** guest cap = 10 (standard + front-row); over-cap is blocked with a lead-capture/waitlist offer.
- **R11** tier exclusivity — selecting a second photo/video tier _mutates_ the existing line (replace, never duplicate); a guest is `EXTRA_GUEST` xor `GUEST_FRONT_ROW`.
- **R12** all math in bani, half-up rounding per discounted line; **R13** no order placed without one explicit confirmation, and the summary is rendered from engine state.

A `optimizeForBudget` function powers the "Regret-Free" mid-chat budget pivot (Wow #1): given a ceiling, it re-packs toward maximum value (e.g. drop `VIDEO_FULL` → keep `PHOTO_STANDARD`, downgrade tiers) and returns the explained `swaps[]` for the model to narrate. Because it's pure TypeScript, the live re-price is deterministic and demo-safe.

---

### Agent loop and the tool set (`lib/agent/`)

The concierge is a `ToolLoopAgent` (`stopWhen: stepCountIs(8)`) whose system prompt encodes persona, the canonical catalog facts (item names EN+RO + prices, for grounding), the conversation strategy (infer-don't-ask; ask the highest-information question first — graduate/event + headcount, then budget, then preferences; after 2–3 turns **propose a complete tiered package** to react to), grounding/implicit-confirmation rules, and the locale rule ("reply in the language of the user's latest message; prices/SKUs/totals are fixed by the catalog and never change with language; formal _dumneavoastră_ in Romanian"). **Business rules are NOT in the prompt** — they live in the tested engine.

Tools (each `execute()` calls the engine and returns the recomputed `MutationResult`; the model only ever sees engine truth):

| Tool                | Input (Zod)                                 | Effect                                                                                                                                                                                                          |
| ------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `searchCatalog`     | `{ query?, tierGroup? }`                    | Read-only lookup so the model can ground item names/prices/rules without inventing them.                                                                                                                        |
| `addItem`           | `{ itemId: z.enum(ITEM_IDS), qty?, meta? }` | Add/increment a line (idempotent on `lineId`); engine auto-adds the ceremony ticket (R1) and validates prerequisites.                                                                                           |
| `removeItem`        | `{ itemId }`                                | Remove a line; engine cascades dependents (R2/R3) and reports the `why`.                                                                                                                                        |
| `setQuantity`       | `{ itemId, qty }`                           | Set absolute qty (mutate, never append); enforces `maxQty`, guest cap (R8).                                                                                                                                     |
| `setGuestCount`     | `{ standard?, frontRow? }`                  | Convenience for multi-attendee edits ("make it 8 guests"); recomputes R5 tier and surfaces savings.                                                                                                             |
| `setGownSize`       | `{ size: z.enum(SIZES) }`                   | Required-at-checkout gown size (R-gown).                                                                                                                                                                        |
| `selectBundle`      | `{ bundleId: z.enum(BUNDLE_IDS) \| null }`  | Apply/clear a bundle; sets ceremony ticket to 1, à-la-carte items stack on top.                                                                                                                                 |
| `applyDiscountCode` | `{ code }`                                  | Validates promo codes server-side; unknown codes return a structured violation, not a fabricated discount.                                                                                                      |
| `setBudget`         | `{ amountBani }`                            | Records the ceiling for proactive nudges.                                                                                                                                                                       |
| `optimizeForBudget` | `{ ceilingBani }`                           | The budget-pivot re-pack (Wow #1); returns explained swaps.                                                                                                                                                     |
| `setCeremonyDate`   | `{ iso }`                                   | Drives R9 early-bird.                                                                                                                                                                                           |
| `getOrderSummary`   | `{}`                                        | Returns the current `BookingSummary` (engine-computed) for narration/recap.                                                                                                                                     |
| `confirmOrder`      | `{ ageConfirmed?, acceptedSummaryHash }`    | **`needsApproval: true`** — the single confirmation gate (R13). On approval, deterministic code writes the order, mints a `bookingRef`, persists it, and the model emits the final summary via `Output.object`. |

The agent loop per turn: receive `UIMessage[]` → model reasons → emits one or more tool calls → each `execute()` mutates the engine and streams back the snapshot → model narrates the delta + a one-line **"why"** (visible-reasoning trace) → loop until no more tool calls or `confirmOrder` requires approval.

---

### Order/cart state and persistence across turns

The **engine cart is canonical**; both the model's context and the rendered card derive from it. State persists keyed by `chatId`:

- **Dev / hackathon default:** an in-memory `Map<chatId, { messages, cart, locale }>` in `lib/store.ts`. Zero setup, fast, fine for the demo and for deterministic tests.
- **Durable option (drop-in):** Vercel KV (Upstash Redis) or SQLite/Postgres behind the same `store.ts` interface. We persist **UIMessage format** (not ModelMessage) so tool parts and the `data-cart` part survive reload, and run `validateUIMessages()` when re-hydrating.
- **Streaming-safe persistence:** save on `onFinish({ messages })` and call `consumeStream()` (un-awaited) so that even if a judge's browser disconnects mid-stream, the confirmed order is still recorded.
- **Confirmed orders** are written to a separate `orders` map/table keyed by `orderId`, which backs the read-only shareable `/order/[id]` page (Wow #2). The shareable page renders the **same** `BookingSummary` object via the same Intl formatter, with `?lang=ro|en` flipping only the presentation — prices are guaranteed identical because they come from stored engine state, never re-asked of the model.

Idempotency: line items have stable ids and order placement is keyed by `chatId + summaryHash`, so a double-confirm or retry can never create two orders or duplicate a line.

---

### Streaming, `useChat`, and Generative UI (the live order-builder)

The client uses `useChat()` with `DefaultChatTransport` (`sendMessage`, local `useState` for the input). The route returns `toUIMessageStreamResponse()`. The differentiator is rendered as **one reconciled live order-builder card**, not scattered per-tool cards:

- The route opens a `createUIMessageStream` writer and, after every engine mutation, calls `writer.write({ type: 'data-cart', id: 'cart', data: bookingSummary })`. Because the `id` is stable, each write **overwrites in place**, so the `<OrderBuilderCard/>` mutates live as the conversation evolves — line items animate in/out, the RON total (with EUR shown alongside) re-renders, and discount badges (R5/R6/R9) appear when they apply.
- Transient per-tool typed parts (`tool-addItem`: `input-streaming` → `input-available` → `output-available`) drive small "adding gown…" affordances; the client always guards on `part.state` before reading `part.input`/`part.output`.
- **Quick-reply chips** (guest counts, yes/no upsell, language toggle, "confirm") speed the live demo and aid accessibility.
- **Accessibility:** the message stream is `role="log"` + `aria-live="polite"`; controls are labeled; chips are keyboard-navigable; WCAG contrast on the card. The streamed text gives perceived-latency wins that protect rubric #2 (naturalness).

This live card makes both the differentiator (right-package assembly) and correctness **self-evident to judges at a glance** — the chat narrates deltas, the card is the source of truth.

---

### Structured output for the final order

The confirmation summary is produced with `generateText` + `Output.object(BookingSummarySchema)` (AI SDK v6; `generateObject` is deprecated), **but the model is fed the engine's already-computed totals** — it formats and localizes, it does not do arithmetic. In practice the `BookingSummary` is already complete from the engine, so `Output.object` is used mainly to wrap a localized, narrated confirmation message around the immutable numbers. The rendered summary (and the shareable page) is built directly from the typed `BookingSummary`, so every line is reconstructible from the catalog — exactly what an engineer judge will probe.

Language detection uses `Output.choice(['en','ro'])` on a cheap model (or inline in the main turn), stored on the chat record and injected into the system prompt each turn; the cart stays language-agnostic so a mid-chat EN↔RO switch leaves the totals byte-identical (Wow / rubric #5).

---

### Provider strategy (Gateway / fallback / LLMok)

All provider config is isolated behind a single env-driven factory (`lib/provider.ts`) so the parallel lanes never touch it:

- **Default:** route through **Vercel AI Gateway** with a `providerOptions.gateway.models` **fallback array**, e.g. primary `anthropic/claude-opus-4.8` (or `claude-sonnet-4.6` if latency matters live) → `openai/gpt-5.5` → `google/gemini-3.1-pro-preview`. A provider rate-limit or outage during the demo is then a non-event.
- **LLMok primary (50% via code `AMBASADA26`):** reachable as an OpenAI-compatible provider via `createOpenAICompatible({ baseURL })`, flipped on with one env var, with the **Gateway as the guaranteed fallback**. We verify the fallback by killing the primary in a dry run before code freeze.
- Model ids are pulled from the Gateway `/v1/models` endpoint at build time (never hardcoded from memory). Step-level `toolCalls`/`toolResults` and `modelAttempts` metadata are logged for the architecture talk in the pitch.

---

### Evals / tests for correctness

Two layers, both runnable in CI on the integration branch:

1. **Pure pricing-engine unit tests (Vitest)** — the real guarantee for rubric #4. Golden snapshots assert exact `BookingSummary` outputs in bani for: each bundle's list-sum vs price vs saving (Essentials 450/399/51, Classic 1100/949/151, **Grand 2130/1749/381**), R5 tiers (3/5/8 guests), R6 combo (−12% on video line only, and that it does _not_ apply under a bundle), R9 early-bird on subtotal, R8 cap blocking, R1–R3 auto-add/cascade, R4 after-party gating, and the **canonical worked example** (Classic + 4 à-la-carte guests + after-party for 3, 35 days early → **163,115 bani / 1,631.15 RON / ≈326 EUR**, embedded VAT 28,309 bani). Float/rounding regressions and cross-lane price drift fail instantly here.
2. **Mock-model tool-selection tests** — `MockLanguageModelV2` + `simulateReadableStream` from `ai/test` to assert the agent picks the _right_ tools on scripted transcripts (EN-only happy path, RO-only, EN↔RO code-switch with a mid-chat budget pivot, over-cap edge case). These let the parallel worktrees develop tools/engine/UI independently and merge with confidence.

A **"contract guard"** CI step fails any PR that touches `lib/contracts/types.ts` unless it's the foundation/integration owner — turning the freeze rule into an enforced gate against the #1 source of merge hell.

---

### Component / module map (this is the parallel-agent contract)

Directory ownership is disjoint; everything imports from the frozen `lib/contracts/types.ts`. Owners map to the four Conductor lanes.

```
src/
  lib/
    contracts/types.ts        # FROZEN contract (Foundation owns; changes via .context proposal queue)
    catalog/
      catalog.ts              # Lane A — typed `as const` seed (single source of truth)
      catalog.schema.ts       # Lane A — Zod validation of the catalog
    pricing/
      engine.ts               # Lane A — applyMutation/computeTotals/validateRules/applyDiscounts/optimizeForBudget (PURE)
      engine.test.ts          # Lane A — golden-snapshot unit tests
    agent/
      concierge.ts            # Lane B — ToolLoopAgent + system prompt + InferAgentUIMessage export
      tools/*.ts              # Lane B — addItem/removeItem/setQuantity/.../confirmOrder (all call the engine)
      prompts.ts              # Lane B — persona, strategy, grounding, locale rules
    provider.ts               # Foundation — env-driven provider factory (Gateway/LLMok + fallback)
    store.ts                  # Foundation/Integration — chatId -> state; orders -> /order/[id]
    i18n/labels.ts            # Lane D — display strings only (NEVER prices), Intl formatters
  app/
    api/chat/route.ts         # Integration owner ONLY — streamText/agent -> toUIMessageStreamResponse + data-cart writer
    (chat)/page.tsx           # Integration owner ONLY — useChat + layout
    order/[id]/page.tsx       # Lane C — read-only shareable summary (?lang=ro|en)
  components/
    ChatPanel.tsx             # Lane C — message stream (role=log, aria-live)
    OrderBuilderCard.tsx      # Lane C — live cart from the data-cart part (in-place overwrite)
    ConfirmDialog.tsx         # Lane C — needsApproval gate UI
    QuickReplyChips.tsx       # Lane C — guest counts / yes-no / language toggle
.context/
    ownership.md  contract.md  contract-changes.md  integration-log.md  decisions.md
conductor.json                # { scripts:{ setup:'npm install', run:'next dev -p $CONDUCTOR_PORT' }, runScriptMode:'concurrent' }
```

**Key interface contracts that let lanes work in parallel without blocking:**

- Lane C builds the `OrderBuilderCard` against **static `UIMessage` fixtures** containing a `data-cart` part, so it never blocks on Lane B; the mock is swapped for the real route at the first integration checkpoint.
- Lane B's tools depend only on the engine's `MutationResult` signature — they compile in isolation against the frozen types.
- Lane A's engine has zero LLM/UI dependencies — pure functions, fully testable on its own.
- The API route + chat page are owned by a single integration owner, eliminating the most common merge conflict.

This module map _is_ the coordination contract: freeze `types.ts` after the foundation phase, pre-declare every dependency so no lane runs `npm install`, and integrate on a staging branch in dependency order (catalog/pricing → tools → route → UI → i18n/demo) every 3–4 hours, promoting to `main` only when typecheck + tests are green.

---

## Conversation & UX Design

> **Design north star.** Every turn should make the family feel _"it assembled the RIGHT package by talking to me — and I can trust every number on it."_ The conversation is the differentiator (rubric #1); the always-visible cart is the proof (rubric #4). This section specifies how the concierge talks, what it asks, how it proposes, how it upsells, how it recovers, and how it renders — all grounded in the canonical catalog.

---

### 1. Conversation design principles (applied here, not in the abstract)

We build a **cooperative concierge**, not a slot-filling interrogator. Seven principles drive every turn:

1. **Infer, don't ask.** Extract multiple facts from one utterance and default safely. _"My daughter graduates next month, my parents are flying in from Spain"_ yields, in one turn: a graduate (→ `CEREMONY_TICKET`), guests (→ `EXTRA_GUEST`), a 30+-day horizon (→ R9 early-bird likely), a remote-family signal (→ `LIVESTREAM`/`VIDEO_*` are _relevant_, not random upsells), and a non-RO origin hint (offer EN). We never re-ask what was volunteered.
2. **Highest-information question first.** Information-gain ordering: _who's graduating + headcount_ → _budget_ → _preferences_. After 2–3 questions we **propose a complete package** to react to, rather than marching through a checklist.
3. **Ground on every meaningful turn.** Reflect the user's stated facts back into the next sentence so errors surface instantly ("So that's your son's ceremony, plus 4 guests for the family — got it.").
4. **Implicit confirmation during collection; exactly ONE explicit confirmation before committing money.** We never ask "are you sure?" after each line. We confirm once, at the `confirmOrder` gate (R13).
5. **Proportional persona.** Warm, celebratory, brief. _"Done — added the gown."_ not _"Your transaction has been successfully processed."_ (Grice's Maxims: say enough, no filler.)
6. **The cart is the source of truth; chat narrates deltas.** Cost is never hidden until the end. The model speaks the _change_ ("+2 guests, new total 1,150 RON"); the panel shows the _state_.
7. **The LLM proposes, the engine disposes.** The model selects catalog items via typed tools; a deterministic engine computes every price, discount, and total. The model never does arithmetic and never free-types the final summary.

---

### 2. The happy path

**Phases:** (1) **Converse** — infer, ask the highest-information question, propose a tiered package, upsell sensibly, adapt to budget. (2) **Confirm** — one explicit review + approval. (3) **Deliver** — itemized confirmation + booking reference + shareable link.

**Shape of a great session (target ≤ 6 turns to a confirmed order):**

| Turn | Agent move                                                                              | Why                                                |
| ---- | --------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1    | Greet + one open question ("Tell me about the graduation")                              | Lets the user volunteer multiple slots             |
| 2    | Ground + ask the single highest-gain follow-up (headcount **or** budget)                | One question per turn                              |
| 3    | **Propose a complete tiered package** (Essentials / Classic / Grand) the user reacts to | The differentiator — assembling, not interrogating |
| 4    | Absorb the reaction, apply one sensible upsell anchored to a stated need                | Helpful, not pushy                                 |
| 5    | Recap the cart + running total, ask for confirmation                                    | Implicit → single explicit confirm                 |
| 6    | `confirmOrder` → itemized summary + booking ref + share link                            | The deliverable                                    |

**Example transcript (English happy path):**

> **User:** Hi, my son is graduating on July 10th and my husband and I plus his two grandparents want to be there.
>
> **Agent:** Congratulations — a big day for your son! 🎓 I've started his booking with his **Graduate Ceremony Seat (150 RON)** and **4 guest tickets (80 RON each)** for you, your husband, and both grandparents. Since the ceremony is over a month away, you'll also qualify for our **5% early-bird discount**. Quick question to get the package right: **roughly what budget are you hoping to stay within?**
>
> _[Cart panel now shows: Ceremony Seat ×1 · Extra Guest ×4 · running total updating live]_
>
> **User:** Maybe around 1,200 RON. We definitely want photos.
>
> **Agent:** Perfect — 1,200 RON gives us nice room. Given you want photos and grandparents are attending, I'd suggest our **Classic package (949 RON)**: it bundles his seat, the **gown rental**, the **Standard photo set (40 edited photos + 5 prints)**, a **highlight video**, and **2 guest tickets** — and it already saves you 151 RON versus booking those separately. You'd add **2 more guest tickets** on top for the grandparents. That lands at **1,109 RON before the early-bird discount**. Want me to set that up?
>
> **User:** Yes, do that.
>
> **Agent:** Done! Here's where we are:
>
> _[Cart: BUNDLE_CLASSIC 949 · Extra Guest ×2 (160) · subtotal, early-bird −5%, VAT-inclusive total all shown per-line]_
>
> One thoughtful add-on: since the grandparents are travelling, a **Private Livestream (120 RON)** lets any family who _can't_ make it watch live. Totally optional — want it, or shall we lock this in?
>
> **User:** Skip the livestream, let's confirm.
>
> **Agent:** Great choice to keep it focused. Here's your final package to review before I confirm — **gown size still needed** so we can reserve the right regalia: what size for your son (XS–XXL)?
>
> **User:** L.
>
> **Agent:** Locked in size **L**. _[shows full itemized summary]_ Shall I confirm this booking?
>
> **User:** Confirm.
>
> **Agent:** 🎉 Confirmed! Booking **SGA-7F3K**. Here's your itemized summary, and a **shareable link** you can send to the grandparents so they have all the details.

Notice: the agent **reasoned out loud** ("because grandparents are attending… so they can watch live"), proposed a **complete** package instead of asking eight questions, surfaced the **early-bird** proactively, upsold **once** with a frictionless decline, and held the **single explicit confirmation** to the end.

---

### 3. Asking the RIGHT questions, proposing the RIGHT package (the differentiator)

This is rubric #1, and it lives in two design moves:

**a) Question discipline.** Only ask for a value that is **required** _and_ **ambiguous** _and_ **costly to get wrong**. From the catalog, that's a short list:

- **Headcount** (drives `EXTRA_GUEST` quantity, R5 group discount, R8 cap) — ask early.
- **Budget** (drives bundle vs à-la-carte, and the budget-pivot wow) — ask second.
- **Gown size** (R-required at checkout, XS–XXL) — ask _only_ once a gown is in the cart, and _just before_ confirmation, never up front.
- **After-party age** (R4, 18+) — ask _only_ if after-party is being added.

Everything else is **inferred or proposed**, never quizzed.

**b) Propose tiers, then react.** After headcount + budget, the agent presents the three canonical bundles as a tiered choice the user _reacts to_:

> **Agent:** Based on what you've told me, here are three ways to go:
> • **Essentials — 399 RON** · seat + gown + 15-photo set. The clean, no-frills choice.
> • **Classic — 949 RON** (most popular) · adds the 40-photo set, a highlight video, and 2 guests.
> • **Grand — 1,749 RON** · the full experience: premium photos, full-ceremony video, hood, photo book, livestream, and 4 guests.
>
> For your group of 4 guests on a ~1,200 RON budget, **Classic + 2 extra guests** fits beautifully. Want that, or lean richer/leaner?

Each proposal carries a **one-line "why"** chip (`+ Highlight video — so grandparents abroad can relive the day`). The user watches the _right_ package being assembled, with audible reasoning — the exact moment the rubric rewards.

---

### 4. Sensible upselling that never feels pushy

Rules of the road, enforced in the system prompt and pacing:

- **One upsell at a time**, never a stack.
- **Anchored to a stated need**, not to margin. Grandparents abroad → `LIVESTREAM` or `VIDEO_*`. Already bought photos → `PHOTO_BOOK` (and the agent notes R7: it _requires_ a photo package, which they have). A premium-photo buyer → `PHOTO_BOOK` to hold the prints.
- **Framed as help, with a frictionless decline.** _"Totally optional — want it, or shall we lock this in?"_ A "no" is celebrated, not re-pitched.
- **Respects the budget.** If the user set a ceiling, an upsell is only offered when it _fits under_ that ceiling; otherwise it's silently withheld.
- **Post-confirmation is a legitimate second window.** After confirming, exactly one warm add ("Want to add a celebration bouquet for 70 RON to be waiting at the venue?").

> **Agent:** You've got the Standard photo set — most families add the **Premium Photo Book (220 RON)** to hold the 5 prints as a keepsake. Want it? _(One offer. Decline = move on.)_

We deliberately **never** push the after-party without an age check, never suggest two add-ons in one turn, and never re-raise a declined item.

---

### 5. The always-visible running order + total

A single **live order-builder card** sits beside (mobile: above/below) the chat and is the source of truth:

- **Per-line:** item name (localized), quantity, unit price, line total — all in **RON primary, EUR secondary** (`5.00 RON/EUR` display rate).
- **Discounts shown as their own lines:** _Group guest discount (−10%, R5)_, _Photo+Video combo (−12%, R6)_, _Early-bird (−5%, R9)_ — each labelled with its rule so a judge can audit it.
- **Footer:** subtotal → discounts → **VAT-inclusive total**, with the **embedded VAT broken out** (`incl. VAT 21%: 283.09 RON`) so it's transparent but never added on top.
- **Live mutation:** the card animates each add/remove/change in place (stable line-item ids, reconciled `data-cart` part) so the chat narrates the delta and the panel reflects it instantly. No surprise costs, ever.

The chat says _"+2 guests, new total 1,150 RON"_; the panel **shows** the recomputed lines. The number the agent speaks is always a number the engine handed it.

---

### 6. Edge cases, handled explicitly

These map directly to rubric #3. Each is a first-class flow, never a restart.

**a) Mid-chat change — "actually make it 3 guests"**

> **User:** Actually, make it 3 guests, not 4.
>
> **Agent:** Updated — **3 guest tickets** now. Heads up: dropping below 4 means we lose the **10% group discount**, so the guest line goes from 288 to **240 RON**. New total **1,061 RON**. _[card animates the guest line down, removes the R5 discount line]_

The engine **mutates** the existing line (stable id), recomputes dependent discounts (R5 threshold crossed), and the agent **echoes the diff + new total**. The user never re-states anything.

**b) Multiple attendees & the discount threshold (delight moment)**

> **User:** Can we add 4 more guests? My whole side of the family is coming.
>
> **Agent:** Lovely — that's **7 guests total** now, which crosses into our **15% group discount tier (R5)**, so you actually _save more per seat_. The guest line is now 7×80 = 560, **−15% → 476 RON**. _[card celebrates: "7 guests unlocked the 15% family discount"]_ That puts us at the **10-guest cap (R8)** check — you're at 7, so plenty of room.

We proactively **surface the saving** (turning a pricing rule into delight) and silently note the R8 cap so we'd catch an over-cap request before it happens.

**c) Discount codes** _(per D4: no promo code is seeded; the tool exists only to handle unknown codes gracefully — the demo never depends on a fabricated discount.)_

> **User:** I have a code — STAR10.
>
> **Agent:** Let me check… **STAR10** isn't active right now — but good news, you're **already getting the 5% early-bird discount automatically** because you're booking more than 30 days out, plus the group-guest saving on your tickets. Want me to double-check the code spelling, or shall we keep going?

Codes are validated by the engine (never the model), and there is **no promo step in the order of operations (R10)** — so an unknown code can never produce a fabricated total. Invalid → graceful, with the discounts they _do_ qualify for (R5/R6/R9) reaffirmed, never a dead-end.

**d) Budget constraint — "keep it under 1,500 RON" (Wow #1, the budget pivot)**

> **User:** Actually, can we keep it under 1,500 RON total?
>
> **Agent:** Absolutely — let me re-pack to fit. _[engine re-optimizes]_ I dropped the **Full Ceremony video (600)** and kept the **Highlight reel (350)** — you still get a cinematic film for the grandparents — and swapped Premium photos down to the **Classic set (320)**. New total **1,438 RON, VAT-inclusive**, under your ceiling. _[card animates line-by-line to the new total]_ The premium video is the easiest thing to add back later if budget opens up.

The **engine re-packs deterministically** to maximize value under the ceiling and **explains each swap**. Pure TypeScript — safe to demo live.

**e) Rule violation — gown without a ticket / hood without gown / after-party age**

> **User:** Just give me the gown, skip everything else.
>
> **Agent:** Happy to set up the **gown rental (120 RON)** — and because the gown is part of the ceremony regalia, it comes with the **Graduate Ceremony Seat (150 RON)**, which every booking needs anyway (that's the core admission). So you're at **270 RON**. What gown size — XS to XXL?

> **User:** Add the after-party for the graduate and 3 guests.
>
> **Agent:** Love it — the after-party is our evening celebration with dinner and music. One thing I have to check: it's **18+**. Can you confirm the graduate and all 3 guests attending are 18 or older?
> **User:** Yes.
> **Agent:** Perfect — **4 after-party tickets (160 RON each) = 640 RON** added. _(If "one is 17":)_ Then I'll book **3 after-party tickets** and leave the under-18 guest off that line — they're still welcome at the ceremony, of course.

The engine returns **structured rule violations** (R2 gown→ticket, R3 hood→gown cascade, R4 age, R7 book→photos, R8 cap) and the agent **explains and resolves them conversationally** — auto-adding the prerequisite, cascading a removal, or gating on the age check. Removing a gown mid-chat **cascades** the hood removal, and the agent says so ("Removed the gown — that also drops the academic hood, since the hood attaches to it").

**f) Over-cap with lead capture (no dead-end)**

> **User:** We need 14 guests.
>
> **Agent:** I can seat up to **10 guests per graduate (R8)** in the system. For 14, let me **flag this for the Star Global team** to arrange extra seating — drop me the best email or phone and they'll confirm the additional 4 within a day. Meanwhile I'll hold your booking at 10.

---

### 7. Error recovery & repair

- **Confidence-tiered behavior:** _act + implicitly confirm_ when confident; _clarify_ when ambiguous; _admit uncertainty + offer choices_ when stuck.
- **Reprompts differ from the first ask.** On a no-match we **rephrase or offer chips**, never repeat verbatim:
  > **Agent (1st):** What budget are you hoping to stay within?
  > **User:** idk
  > **Agent (repair):** No problem — most families land in one of these: **Essentials ~400**, **Classic ~950**, or **Grand ~1,750 RON**. Which feels closest?
- **Absorb interjections.** A mid-flow question ("wait, what's in the Classic again?") is answered _then_ the flow resumes — we never refuse because "it wasn't the current slot."
- **Off-topic redirect, politely:** a question outside booking gets a one-line friendly redirect back to the package.
- **Graceful human fallback** (lead capture) whenever the agent genuinely can't help — the agent never dead-ends a judge poking at edges.

---

### 8. Confirmation + the final itemized summary UX

- **One explicit gate (R13).** `confirmOrder` is a human-in-the-loop approval; no order is placed until the user clicks/says **Confirm**. The agent can _provably_ not place an unconfirmed or mispriced order.
- **Pre-confirm checklist.** Just before the gate, the agent ensures required fields are present (gown **size** if a gown is in cart; after-party **age** confirmed) — asked _here_, not earlier.
- **The summary is rendered from engine state, never free-typed by the model.** It includes: booking reference (e.g. **SGA-7F3K**), every line item (name, qty, unit, line total), each discount with its rule id, subtotal → discounts → **VAT-inclusive total**, **embedded VAT broken out**, RON primary + EUR secondary, ceremony date, gown size, and after-party headcount.
- **Closing artifacts:** a clean confirmation card, a **copyable/shareable link** (`/order/[id]`), and a **QR** for the family-abroad hand-off — the demo's emotional climax and the brief's explicit deliverable.

**Itemized summary (rendered example):**

```
Booking SGA-7F3K — confirmed ✓        Ceremony: 10 Jul 2026
─────────────────────────────────────────────────────────
Classic Package (seat · gown L · 40 photos · highlight video · 2 guests)
                                              949.00 RON   (190 €)
Extra Guest Ticket            × 2              160.00 RON    (32 €)
─────────────────────────────────────────────────────────
Subtotal                                     1,109.00 RON
Early-bird discount (R9, −5%)                  −55.45 RON
─────────────────────────────────────────────────────────
TOTAL (VAT incl.)                            1,053.55 RON  (≈211 €)
   incl. VAT 21%                               182.85 RON
─────────────────────────────────────────────────────────
[ Copy link ]   [ Share with family ▸ QR ]
```

_(Numbers above are illustrative of the layout; the live total is always whatever the engine computes per R10's deterministic order of operations.)_

---

### 9. Multilingual EN/RO with seamless code-switching

Language is **detected per message** and the reply **mirrors** it. The **cart stays byte-identical** on a language switch, because money and rules are language-agnostic (English enum SKUs, integer bani); only the _narration_ and the _display labels_ change.

> **User:** Adaugă și un after-party, te rog. Și vreau și un video.
>
> **Agent:** Cu plăcere! Am adăugat **biletul de petrecere (after-party)** și un **video rezumat (3–4 min)**. O singură verificare: petrecerea este **18+** — confirmați că toți participanții au peste 18 ani? Totalul actualizat este **1.398,00 lei** (≈ 280 €). _[card unchanged in structure; labels render in RO, RON formatted 1.398,00 lei]_

Romanian specifics we honor: **comma-below ș/ț** (U+0219/U+021B, not cedilla), **ro-RO number format** (`1.398,00 lei`, symbol after), and **formal "dumneavoastră"** register by default for a commercial booking. The summary and share link can be regenerated in either language on demand (`?lang=ro`) from the _same_ state — for an international student, the official confirmation can be bilingual (their language + Romanian) so it's valid for the Romanian venue. A discreet header **language toggle** pins the reply language for ambiguous openers, but we **never** force an upfront language picker — we detect first.

---

### 10. Accessibility & mobile

- **Screen-reader-first chat stream:** the message list is `role="log"` with `aria-live="polite"` so streamed agent replies are announced; the cart panel is a labelled landmark whose total updates are announced on change.
- **Labelled controls & keyboard nav:** every icon button (confirm, share, language toggle, quick-reply chips) has an accessible name; full tab-order; Enter to send; Escape to dismiss overlays.
- **Quick-reply chips** for common answers (guest counts, yes/no upsell, gown size, language) reduce typing, speed the live demo, and double as larger touch targets for screen-reader and motor accessibility.
- **WCAG contrast** on all text and on the discount/total emphasis; never encode meaning by color alone (discount lines are labelled, not just green).
- **Mobile layout:** single-column with the **live cart collapsible** as a sticky summary bar showing the running total, expandable to the full itemized card — cost is never off-screen. Streaming text with a typing indicator keeps perceived latency low (protecting rubric #2, naturalness) even on conference Wi-Fi.
- **Reduced motion:** cart animations respect `prefers-reduced-motion`, falling back to instant state updates.

---

## Execution Plan

> **Operating principle for a solo founder + N parallel Claude Code instances:** you are not a coder this weekend — you are the _integration bottleneck and the contract author_. Your scarcest resource is your own attention at merge time. The entire plan below is engineered to (a) front-load the shared contract so agents never wait on each other, (b) give every agent a disjoint directory so 90% of work merges trivially, and (c) batch your review into predictable integration windows instead of a continuous merge firehose. The differentiator the judges reward — _"assembles the RIGHT package through conversation"_ — lives in two files (the agent system prompt and the tool definitions), so those get **your** direct attention, not a hands-off slot.

---

### 1. Interface-first contracts (land this BEFORE fanning out)

Nothing parallel starts until one **Foundation commit** is on `main`. This is 60–120 minutes of serial work by you (with one Claude Code instance) and it is the single highest-leverage thing you do all weekend. Everything downstream imports from it and compiles in isolation against stubs.

**The Foundation commit contains:**

- **Scaffold (once, never again):** `create-next-app` (App Router, TypeScript, Tailwind), `shadcn` init, and the **full `package.json` with every dependency you will need for the whole event** pre-declared and installed: `ai`, `@ai-sdk/react`, `zod`, `@ai-sdk/openai` (for LLMok via `createOpenAICompatible`), the AI Gateway provider, `qrcode.react` (for the shareable-link wow), `vitest`. **No agent ever runs `npm install <pkg>` after this** — lockfile churn across worktrees is merge-hell source #2.
- **The frozen contract file** — `src/lib/contracts/types.ts` — exporting the types every lane depends on. This is the API the lanes agree on:
  - `Sku` (string-literal union of all 17 catalog ids: `'CEREMONY_TICKET' | 'EXTRA_GUEST' | 'GUEST_FRONT_ROW' | 'GOWN_RENTAL' | 'GOWN_HOOD' | 'PHOTO_BASIC' | ...`) and `BundleId` (`'BUNDLE_ESSENTIALS' | 'BUNDLE_CLASSIC' | 'BUNDLE_PREMIUM'`).
  - `Money` = `{ bani: number; ron: number; eurApprox: number }` — **integer bani is canonical**, RON/EUR derived for display only (`eur = round(bani / 100 / 5.00)`).
  - `CartItem` = `{ sku: Sku; qty: number; size?: GownSize; isFrontRow?: boolean }`, `Cart` = `{ items: CartItem[]; bundleId?: BundleId; ceremonyDate?: string; locale: Locale }`.
  - `LineItem` = `{ sku: Sku; label: string; qty: number; unitPriceBani: number; lineSubtotalBani: number; discountBani: number; ruleId?: RuleId; why?: string }` — note the `why` and `ruleId` fields: the **visible reasoning trace and rule citations are part of the contract**, not an afterthought.
  - `BookingSummary` = `{ lines: LineItem[]; subtotalBani; discountsBani; totalBani; vatBani; total: Money; bookingRef?: string; appliedRules: RuleId[] }` — the canonical, auditable artifact every surface renders from.
  - `RuleId` = `'R1' | ... | 'R13'`, `RuleViolation` = `{ ruleId: RuleId; message: string; suggestion?: string }`.
  - `Locale = 'en' | 'ro'`, `GownSize = 'XS'|'S'|'M'|'L'|'XL'|'XXL'`.
  - **Tool I/O Zod schemas** (the contract between Track D agent/tools and Track A engine): `addItemSchema`, `removeItemSchema`, `setGuestCountSchema`, `setBudgetSchema`, `applyBundleSchema`, `setCeremonyDateSchema`, `confirmOrderSchema` — `inputSchema` references `z.enum` of `Sku`/`BundleId` so **the model literally cannot invent an item**.
  - **The UIMessage data-part shape** for the live cart: `type DataCartPart = { type: 'data-cart'; id: 'cart'; data: BookingSummary }` (stable id → overwrites in place).
- **Stub signatures** that compile and return empty/typed defaults so all lanes build immediately:
  - `src/lib/pricing/engine.ts` → `export function applyMutation(cart: Cart, m: Mutation): Cart`, `export function computeSummary(cart: Cart): BookingSummary`, `export function validate(cart: Cart): RuleViolation[]` — all stubbed to return placeholder shapes.
  - `src/lib/catalog/catalog.ts` → `export const CATALOG` typed `as const` with a _single_ seeded item so types resolve; Track B fills the rest.
  - i18n namespace list declared (`catalog`, `summary`, `conversation`) with an empty `ro`/`en` skeleton.
- **`.context/` coordination bus** seeded (see §3) and **`conductor.json`** committed: `{ "scripts": { "setup": "npm install", "run": "next dev -p $CONDUCTOR_PORT" }, "runScriptMode": "concurrent" }` so every workspace's dev server runs on its own port without clashes.

**Freeze rule:** once pushed, `src/lib/contracts/types.ts` is **frozen**. No agent edits it directly. Changes flow through the `.context/contract-changes.md` proposal queue (§3) and are applied by **you** to `main`; other lanes rebase. Optionally enforce with a `conductor.json` check that fails any PR whose diff touches the contract file unless it's yours.

---

### 2. Workstream decomposition — disjoint ownership, low conflict

Six tracks, each owning a **disjoint directory set**. The golden rule: _two agents never edit the same file._ Files that are natural shared seams (the chat API route, the chat page) are owned by exactly **one** integration lane.

| Track                                   | Owns (exclusive dirs/files)                                                      | Deliverable                                                                                                                                                                                                                                                                                                                        | Depends on                          | Parallel?                                    |
| --------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------- |
| **A — Pricing & Rules Engine**          | `src/lib/pricing/**`                                                             | Pure, unit-tested `applyMutation` / `computeSummary` / `validate`; R1–R13 enforced; integer-bani math; RON+EUR formatting; golden-snapshot tests. **The single source of truth for every number.**                                                                                                                                 | Contract + Catalog stub             | ✅ from hour 0 of fan-out                    |
| **B — Catalog & Seed Data**             | `src/lib/catalog/**`                                                             | Full typed `CATALOG` + `BUNDLES` + `DISCOUNTS` from the canonical spec (17 items, 3 bundles, R5/R6/R9 tables, `listValueBani` exact so savings reconstruct). Append-only data.                                                                                                                                                     | Contract                            | ✅ (near-zero conflict; data file)           |
| **C — Chat UI & Generative Order Card** | `src/app/(chat)/**`, `src/components/**`                                         | Streaming chat (`useChat` + `DefaultChatTransport`), the **live order-builder card** rendering the reconciled `data-cart` part in place, quick-reply chips, accessibility (`role="log"`, `aria-live="polite"`), confirm UI. Builds against a **mock streaming route** first.                                                       | Contract (renders `BookingSummary`) | ✅ (mock fixtures unblock it)                |
| **D — Agent, Tools & API Route**        | `src/lib/agent/**`, `src/lib/tools/**`, `src/app/api/chat/route.ts`              | The system prompt (concierge persona, infer-don't-ask, propose-tiered-packages, grounding, one explicit confirm), the tool definitions wrapping Track A's engine, `confirmOrder` with `needsApproval`, provider factory (LLMok primary / Gateway fallback). **This is the differentiator — your best agent + your direct review.** | Contract + A (engine) + B (catalog) | ⚠️ partly serial — owns the route seam alone |
| **E — i18n EN/RO**                      | `src/i18n/**`                                                                    | EN + RO label maps for the 6 named items + all 17 SKUs + summary headings; `Intl.NumberFormat('ro-RO', { currency: 'RON' })`; correct comma-below `ș`/`ț` (U+0219/U+021B); formal _dumneavoastră_ register; per-message detection wiring. **Display strings only — never prices.**                                                 | Contract (label keys = SKUs)        | ✅ (string tables; no logic overlap)         |
| **F — Demo Seed, README & Pitch**       | `src/lib/demo/**`, `README.md`, `pitch/**`, `app/order/[id]/**` (shareable page) | Seeded golden-path persona, scripted edge-case transcripts, README (30s quickstart + architecture diagram + "edit one catalog file" section + Vercel deploy button), the read-only `/order/[id]` shareable summary page + QR, the 5-min pitch script.                                                                              | Contract; consumes A+B+D late       | ✅ (mostly docs/data until late)             |

**Serial vs parallel:**

- **Serial (you):** Foundation commit → then every integration window → then final freeze rehearsal. Track D's route seam is single-owner; never split it.
- **Parallel (agents):** A, B, C(mock), E, F can all run **simultaneously from the moment the Foundation lands**. Track D starts in parallel too but is the one to **rebase last** in each window because it depends on A+B and owns the route.
- **Dependency-ordered integration:** B → A → D → C → E → F. Merge in that order each window so each lane rebases onto a green base.

**Why this is low-conflict:** A and B are pure functions / append-only data behind stable signatures. C renders from a typed `BookingSummary` it gets via mock fixtures, so it never blocks on D. E is string tables keyed by the frozen `Sku` enum. F is docs + a read-only page reusing the engine. The only true seam — the chat route — has exactly one owner.

---

### 3. Conductor `.context` + PRs-to-main integration

Use `.context/` (gitignored cross-agent notes) as an **async coordination bus** so you're not Slacking yourself between worktrees. Seed every agent's opening prompt with _"read `.context/ownership.md` and `.context/contract.md` first; you own ONLY <dir>; do not edit outside it; do not scaffold; do not `npm install`; append any contract change to `.context/contract-changes.md` and STOP."_

**Files in `.context/`:**

- `ownership.md` — the table from §2. The enforced source of truth for who-touches-what.
- `contract.md` — human-readable summary of the frozen types + tool schemas + the canonical catalog numbers + R1–R13 + the discount order of operations (R10). The shared mental model.
- `contract-changes.md` — append-only **proposal queue**. An agent that needs a contract change writes a proposal and halts; **you** apply it to `main`, then tell lanes to rebase. No direct edits to the frozen file, ever.
- `integration-log.md` — you log each merge: which lanes, base SHA, typecheck/test result, anything that broke.
- `decisions.md` — provider strategy (LLMok `AMBASADA26` primary via `createOpenAICompatible`, Gateway fallback with a `models[]` array, env-swappable), model ids, deferred-scope decisions. This is your pitch's "trade-offs" source material.

**PR / merge mechanics (solo-tuned):**

- Each Conductor workspace = its own worktree/branch. Agents open a **PR to a staging `integration` branch**, not to `main`.
- **Before opening a PR, the agent rebases its lane onto the latest `integration`** so conflicts surface in the worktree (the agent resolves them), not in your lap.
- **Integration windows every ~3–4h** (not continuous): you pull all open lane PRs onto `integration` in dependency order (B→A→D→C→E→F), run `npm run typecheck && npm test` (the **golden-snapshot pricing tests are the gate** — they prove rubric #4 and catch any cross-lane price drift the instant it merges), fix any seam issues, and **promote `integration` → `main` only when green.** Log it in `integration-log.md`.
- A "contract guard" pre-merge check (CI or `conductor.json` `checks`) that **fails any PR touching `contracts/types.ts` unless it's the foundation/integration owner** turns the freeze from a convention into an enforced gate — eliminating merge-hell source #1 automatically.

---

### 4. Hour-by-hour 48h timeline (Fri eve → Sun noon freeze → demo)

Event runs **June 5–7, 2026; hard CODE FREEZE Sunday noon; live judged Demo Day after.** Times below assume a Friday ~18:00 kickoff. The non-negotiable checkpoint: **a "floor version" — a real end-to-end booking that ends in a correct itemized summary — must work by Saturday ~14:00 (hour ~20).** Everything after that is polish + the two wows + rehearsal.

**FRIDAY (kickoff + foundation) — hours 0–6**

- **H0–0.5 (18:00):** You alone. Decide provider strategy, record in `decisions.md`. Confirm LLMok key + Gateway fallback both authenticate.
- **H0.5–2 (18:30–20:00) — SERIAL, the most important block of the weekend:** `create-next-app` + Tailwind + shadcn; commit **full** `package.json`; author and freeze `src/lib/contracts/types.ts` + all tool Zod schemas + the `data-cart` part shape; stub `engine.ts`, `catalog.ts`, i18n skeleton; seed `.context/*`; commit `conductor.json`. **Push to `main`.**
- **H2–2.5 (20:00):** Spawn the worktrees and fan out A, B, C(mock), D, E, F with their scoped prompts. **Milestone M1: contract on main, all lanes building.**
- **H2.5–6 (20:30–23:30):** Parallel build begins. Your focus: **Track D** (system prompt + tools — the differentiator). Track B should be done first (it's just data) — verify the catalog numbers match the canonical spec exactly (Grand list = 213000 bani, price 174900, saving 38100). Track A writes golden-snapshot tests against B.
- **H6 (~00:00) — INTEGRATION WINDOW 1:** Merge B + A to `integration`. Gate: pricing golden-snapshot tests green (the worked example: Classic bundle + 4 à-la-carte guests + after-party ×3, 35 days early → **163,115 bani / 1,631.15 RON**, VAT 28,309 bani). Promote to `main`. **Milestone M2: deterministic engine + catalog correct and on main.** Sleep.

**SATURDAY (build to floor, then wows) — hours ~9–30**

- **H9–13 (09:00–13:00):** Track D wires the real route to the engine tools; Track C swaps its mock route for the real streaming route. Track E plugs in EN/RO labels + formatting. You pair-review D's system prompt for the _propose-tiered-package_ and _grounding/implicit-confirm_ behavior.
- **H13–14 (13:00–14:00) — INTEGRATION WINDOW 2:** Merge D → C → E onto `integration`, typecheck + test, promote to `main`.
- **🎯 H~14 (14:00) — FLOOR-VERSION CHECKPOINT (M3):** A live booking runs end-to-end in the browser: converse → agent proposes a package → add/remove items with live cart updates → one explicit confirm → **correct itemized summary with booking ref**, in EN and RO. _If this is not working by now, freeze all wow work and all hands fix the core._ This is the rubric-complete spine; nothing else matters until it's solid.
- **H14–20 (14:00–20:00) — WOW #1 (build first):** Live **mid-chat budget pivot** that re-packs to a ceiling and re-prices instantly with per-line "why" swaps. It's pure deterministic engine work in Track A + a `setBudget` tool in D — **low risk, high jaw-drop, hits rubric #3.** Track F builds demo seed + README + `/order/[id]` shareable page in parallel.
- **H20–21 (20:00) — INTEGRATION WINDOW 3:** Merge budget-pivot + shareable page scaffold. Promote to `main`. **Milestone M4: core + Wow #1 on main.**
- **H21–28 (21:00–04:00) — WOW #2:** **Shareable family booking link + QR** (read-only `/order/[id]?lang=ro`, same engine state, QR shown on stage). Track F + Track C. Hold Higgsfield gown/photo preview as **optional, async, pre-cached** — never on the critical path. Stagger sleep.
- **H28 (~04:00) — INTEGRATION WINDOW 4:** Merge Wow #2. **Milestone M5: both wows on main.**

**SUNDAY (freeze, rehearse, demo) — hours ~30–42**

- **H30–34 (00:00–04:00 overlap / morning):** Final polish, edge-case handling (cascade rules R3/R4, guest cap R8 lead-capture, tier exclusivity R11), accessibility pass, RO native-check of strings.
- **H34–35.5 (10:00–11:30) — FINAL INTEGRATION WINDOW 5:** Last merges. Run the **full golden-path + all canned edge-case transcripts** (EN-only, RO-only, EN↔RO code-switch with mid-chat budget cut). Promote to `main`. **Deploy to Vercel; capture the live URL.**
- **🛑 H36 (12:00 SUNDAY) — HARD CODE FREEZE.** No new features. `main` is locked. From here: rehearsal, backup recording, pitch only.
- **H36–38 (12:00–14:00) — POST-FREEZE (no code except demo-breaking hotfixes):**
  - **Record a flawless backup video** of the full demo + both wow moments — insurance against on-stage wifi/rate-limit failure.
  - Rehearse the golden path to **muscle memory** with a timer; pre-warm the model connection seconds before. Verify the **provider fallback** by killing the primary in a dry run.
  - Finalize the 5-min pitch: 15s human hook → 30s problem → 30s solution → ~3min live demo ending on the **confirmed itemized summary** + budget pivot + QR hand-off → ~45s adoption close (RON-priced, one-file catalog, deployable Monday).
- **H38+ :** Demo Day, live judging in Problem/Solution/Demo format.

**Buffer:** the 6 hours from freeze (Sun noon) to demo are 100% buffer + rehearsal — that's deliberate. If any integration window slips, the **floor-version checkpoint at H14 is the line in the sand**: protect it by cutting Wow #2 first, then Wow #1, before ever touching the core.

---

### 5. Parallel-agent pitfalls + how to avoid merge hell

| Pitfall (the three real conflict sources + the classics)                                              | Structural avoidance                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Multiple agents editing `contracts/types.ts`** (merge-hell #1)                                      | Freeze after Foundation; route all changes through `.context/contract-changes.md`; enforce with a contract-guard check that rejects unauthorized diffs to the file.                     |
| **Independent `npm install` → lockfile churn** (merge-hell #2)                                        | Pre-declare **every** dependency in the Foundation `package.json`; agent prompts forbid ad-hoc installs.                                                                                |
| **Two agents touching the chat route/page** (merge-hell #3)                                           | Single owner: Track D owns `api/chat/route.ts`, Track C owns the page. Never split a seam.                                                                                              |
| **Agents re-scaffolding** (`create-next-app`/`shadcn init`) inside their lane, overwriting Foundation | Each prompt states explicitly: _"the app already exists; do NOT scaffold."_                                                                                                             |
| **Interface drift** — an agent silently "improves" a contract type and breaks every lane at merge     | Freeze + proposal queue; the contract guard makes it un-mergeable.                                                                                                                      |
| **Catch-all helper collisions** (`src/lib/utils.ts` created by two lanes)                             | Namespace utilities inside each lane's own dir; no shared `utils.ts`.                                                                                                                   |
| **Prices duplicated in catalog AND i18n, then desyncing**                                             | Catalog (Track B) is the **only** place numbers live; i18n (Track E) holds display strings only — architecturally impossible to desync.                                                 |
| **Continuous merge-to-main thrash** for a solo founder                                                | Batch into the 5 timed integration windows on a staging `integration` branch; promote to `main` only when typecheck + golden-snapshot tests are green.                                  |
| **Too many agents (5+)** → coordination cost > parallelism gain                                       | Cap concurrent active lanes at 3–4; you're the integration bottleneck. Spend spare capacity on Track D (the brain) and rehearsal, not a 7th lane.                                       |
| **LLM doing arithmetic / free-typing the summary** (rubric #4 killer)                                 | All math in Track A's pure functions; the model only selects via typed tools; the summary renders from `BookingSummary`. Golden-snapshot tests are the integration gate.                |
| **Higgsfield/wow features on the critical path**                                                      | Gated as optional async work in C/F, pre-cached assets only, promoted **only** after the floor version is rock-solid.                                                                   |
| **Persistence/reload breakage** of the live cart on the demo machine                                  | Persist UIMessage format (not ModelMessage) via `onFinish` + non-awaited `consumeStream()`; `validateUIMessages()` on reload so a mid-stream disconnect can't lose the confirmed order. |

**The one rule that prevents most pain:** _if a task would make two agents touch the same file, it's not parallel — sequence it, or give it to one owner._ Everything else in this plan is just disciplined application of that rule plus timed, gated integration.

---

## Demo, Pitch & Deliverables

> **⚠️ Real-data demo (canonical) is in §0.5 D/E/G.** Lead the live demo with the **class-representative hero flow on Star Global's real catalog** (pick liceu, 150 graduates, EXPERT outdoor → banquet venue → threshold coach unlocks the live band → **artist-economics**: "Antonia fits at +250 RON/grad, INNA would be +550" → **budget pivot** "under 1,100 RON/grad" → confirmed itemized class plan + QR), then a 30-second **individual** flow (personalize a toca + book a Mamaia photo-shoot slot). The English/RON individual script below remains a valid structural template; swap its items for the real v2 catalog and the corrected running order.

> The single sentence every minute of this section serves: **"It assembled the RIGHT package by _talking_ to me — and I can trust every number on it."** That fuses rubric #1 (the explicit differentiator) with rubric #4 (correctness). The demo is the emotional peak; the pitch is the story that frames it; the deliverables are what lets Star Global deploy it Monday.

---

### 1. The 5-Minute Pitch (Problem / Solution / Demo)

Format the judges expect: **Problem → Solution → Demo → Impact**. Rehearse with a visible timer; a calm, complete golden path that lands the confirmed itemized summary beats a frantic feature tour. The demo is ~3 minutes of the 5 — protect it.

**Roles:** Solo founder narrates and drives. Have the app pre-loaded, model connection pre-warmed (send one throwaway message backstage 30s before going on), and the backup video cued in a second tab.

#### 0:00–0:20 — The Hook (emotional beat, no architecture)

> _"Andrei is graduating in Cluj. His mom is in Spain, his grandparents in Italy. He has to book his gown, his guests, photos, the after-party — from a Romanian web form he half-understands, terrified he'll forget the one thing that matters or blow the family budget. This is a once-in-a-lifetime day, and we make families fill out a spreadsheet."_

Show: a single warm hero frame — the chat app open, empty, cursor blinking. No slides yet.

#### 0:20–0:50 — The Problem (Star Global's real pain, at scale)

> _"Star Global Academic runs graduations and galas across Romania. Every season, staff hand-hold hundreds of families through the same conversation — what's included, what it costs, can grandma watch from abroad. It's emotional, multi-stakeholder, budget-sensitive, and rule-heavy: gown sizing, guest caps, after-party age limits, photo/video bundling. Forms can't sense any of that. And the moment you put an AI on it, it hallucinates the price."_

Show: one clean slide — three pain icons (overspend / miss the moment / get the rules wrong). State the stakes; don't dwell.

#### 0:50–1:20 — The Solution (the reframe + the architecture promise)

> *"So we built the **Regret-Free Graduation Concierge**. Not a chatbot that takes an order — an agent that assembles the *right* package the first time, by talking to you, and **provably cannot misprice it**. The trick: the language model only proposes; a deterministic, unit-tested pricing engine disposes. The model never does arithmetic. Watch."*

Show: a single architecture slide held for ~10 seconds — **"LLM proposes (tool calls) → Pricing Engine disposes (RON, every rule) → Live cart."** Then drop the slide and go full-screen on the app. Lead with the demo, not the diagram.

#### 1:20–4:20 — The Demo (the emotional peak — see §2 for the exact script)

Run the golden path live. Narrate sparingly; let the agent's visible reasoning and the animating cart do the talking. The mandatory beats, in order:

1. Natural package assembly from one plain-language message (rubric #1).
2. A sensible, _anchored_ upsell the user accepts (rubric #1, #5).
3. Multiple attendees + a **group discount auto-surfaced** (rubric #3).
4. A **mid-chat budget pivot** that re-prices line-by-line (rubric #3 — the jaw-drop).
5. A **mid-conversation switch to Romanian** with the cart byte-identical (rubric #5).
6. The **single explicit confirmation** → confirmed, itemized order summary + booking reference.
7. **"Share with mom"** → QR on screen → the same plan opens in Romanian (stretch goal).

The emotional beat lands at the confirmation: _"That's the whole day, every number traceable to the catalog, and Andrei's mom in Spain just opened it on her phone — in Romanian."_

#### 4:20–5:00 — Impact & Adoption Close (the EUR 500 hook)

> _"This is deployable for next season by editing one catalog file. Deterministic correctness means trust. Multilingual means international students. The shareable link means organic referral and far less staff back-and-forth. It's not a demo — it's a staff-time-saving sales tool Star Global could ship Monday. Repo's public, live URL's in the README."_

Show: the one-pager / README quickstart slide with the live URL + "Deploy to Vercel" button + "edit `catalog.ts` to change prices." End on the confirmed summary still visible behind it.

---

### 2. The Live Demo Script (exact utterances)

> **⚠️ CORRECTED RUNNING ORDER (rehearse THIS order — it overrides the turn sequence below).** The adversarial review caught three issues in the original draft: (a) the budget pivot can't come _before_ the after-party add or the agent looks like it's ignoring the budget it just set; (b) gown **size** must be collected before `confirmOrder` to satisfy the Floor DoD; (c) no promo code (D4). The canonical, internally consistent order is:
>
> 1. **Open** (one plain-language message → infer ceremony + gown + photos + guests).
> 2. **Guests + photo tier** → R5 group-discount celebration.
> 3. **Sensible upsell** (highlight video, R6 combo) → accepted.
> 4. **Switch to Romanian + add after-party** (with 18+ confirmation, R4) — total climbs; shows EN↔RO with a byte-identical cart.
> 5. **Budget pivot** ("ține-l sub 1500 RON" / "keep it under 1500") → engine _re-packs_ the now-higher cart under the ceiling and explains each swap (the jaw-drop, and now it makes narrative sense because the user just over-added).
> 6. **Collect gown size** (XS–XXL) — the one required field, asked just before the gate.
> 7. **One explicit confirm** → itemized summary + booking ref (the deliverable + emotional peak).
> 8. **Share with family** → QR → `/order/[id]?lang=ro` renders the same plan.
>
> The numbered turns below are the original draft and remain useful for the exact utterances and "expect" notes — just **execute them in the corrected order above** (move the after-party add ahead of the budget pivot, and insert the gown-size question before the confirm).

This is **"on rails but real"**: a rehearsed golden path against the _real_ engine. Type these verbatim (or paste from a notes file). Every number below is reconstructible from the canonical catalog — say a few of them out loud so the audience hears that they match the cart.

> **Persona to keep in your head:** Andrei, graduating in 35 days (so early-bird R9 is live), parents + grandparents attending, family abroad.

**Turn 1 — Open with one plain-language message (forces inference, not interrogation):**

```
Hi! I'm graduating next month in Cluj and I want to sort out the whole day —
gown, some good photos, and seats for my parents who are flying in.
```

- **Expect:** Agent reflects back ("graduation, gown, photos, guests for your parents"), auto-adds the required `CEREMONY_TICKET` (R1), adds `GOWN_RENTAL` (and notes it'll need a size, R-sizing), proposes a photo tier, and asks the **one highest-information question** — how many guests. Cart card appears: Ceremony Seat 150 RON, Gown 120 RON, total animating.
- **Differentiator cue to narrate:** "Notice it didn't interrogate me — it inferred the ceremony seat is mandatory and proposed a complete starting package."

**Turn 2 — Multiple attendees + answer the guest question:**

```
4 guests — my mom, dad, and both grandparents. And yes photos sound good,
the nicer package.
```

- **Expect:** Agent sets 4× `EXTRA_GUEST`, **proactively surfaces the group discount** (R5: 4–6 guests → −10% on the guest line), adds `PHOTO_STANDARD` (the "nicer" tier, the most-popular Classic photo). Visible reasoning chip: _"4 guests unlocks the family discount — you just saved 32 RON on guest tickets."_ Cart shows the discounted guest line.
- **Narrate:** "It celebrated a discount I didn't even ask for — that's a pricing _rule_ turned into a delight moment."

**Turn 3 — The sensible upsell (anchored to a stated need, frictionless decline):**

- **Expect the agent to upsell** video, framed as help: _"Since your grandparents are travelling, a Highlight Reel (350 RON) lets them keep the moment — and with photos already in your cart, the photo+video combo takes 12% off the video. Want me to add it?"_ (R6 combo discount.)
- **You accept:**

```
Yes, add the highlight video for grandma.
```

- **Expect:** `VIDEO_HIGHLIGHT` added at 350 RON, **−12%** applied to the video line only (R6 → 308 RON), reasoning chip explains the combo. One upsell, one turn, easy yes.

**Turn 4 — The mid-chat budget pivot (the jaw-drop, rubric #3):**

```
Hmm, this is getting up there. Can you keep the whole thing under 1500 RON?
```

- **Expect:** The engine re-packs to fit the ceiling and the agent **explains each swap** out loud — e.g. _"To land under 1500 I'd downgrade Photography Classic → Essential (saves 140) and keep the discounted video and all 4 guests. New total: [engine number] RON."_ The cart **animates line-by-line** to the new total. No restart, dependent discounts recompute.
- **Narrate the money:** read the new total off the card and say "that's the engine, not the model — I'd bet the prize on that number."

**Turn 5 — Switch to Romanian mid-conversation (rubric #5, the multilingual wow):**

```
Perfect. Și adaugă, te rog, și after-party pentru mine și părinți. Toți peste 18 ani.
```

- **Expect:** Agent **replies in Romanian** (formal register), adds `AFTER_PARTY` ×3 (graduate + 2 parents) after the 18+ confirmation in the message (R4), prices it (3×160 = 480 RON), and the **running cart total is byte-identical to what the RON math would be in English** — same SKUs, same bani, only the narration language changed. EUR shown alongside RON.
- **Narrate:** "Same agent, same cart, same correct total — it just switched languages. For an international student booking a Romanian venue, that's the whole game."

**Turn 6 — The single explicit confirmation (the gate, rubric #4/#13):**

```
Da, confirmă comanda.
```

- **Expect:** This is the _only_ explicit confirmation in the whole flow (needsApproval gate). On approval, deterministic code places the order and renders the **itemized summary**: every line item with qty + unit RON, the −10% guest discount, the −12% video combo, the −5% early-bird on subtotal (R9, 35 days out), the **VAT-inclusive total** with the embedded VAT broken out, ≈EUR alongside, and a **booking reference** (e.g. `SGA-7Q4F2`).
- **Beat:** Pause here. This is the deliverable. Let it sit on screen.

**Turn 7 — Share with family (stretch goal, viral close):**

```
Trimite-i asta mamei.   (or: "Share this with my mom")
```

- **Expect:** A **shareable link + QR code** appears. Hold your phone (or a second window) to the QR → the read-only `/order/[id]` page opens rendering the **same** itemized plan from the same engine state, in Romanian (`?lang=ro`).
- **Close line:** _"Andrei's mom in Spain just got the whole plan, in her language, with a total she can trust. That's regret-free."_

#### Fallbacks (rehearse all three; a CTO judge will respect the engineering)

1. **Seeded / "demo mode" flag.** An env flag (`DEMO_MODE=1`) pins a fixed persona and, if needed, swaps the live model for canned-but-realistic streamed responses (MockLanguageModelV2 fixtures) while keeping the **real pricing engine**. The conversation is scripted; the math is genuine. Use this if wifi is hostile or the model is slow — the totals are still provably correct.
2. **Provider fallback (silent).** Primary via AI Gateway / LLMok (code `AMBASADA26`), with a tested `models[]` fallback array (e.g. Anthropic → OpenAI). Verify by killing the primary in a dry run before the event. A rate-limit mid-demo becomes a non-event.
3. **Recorded backup video.** A flawless full-run screen recording (with the QR moment) lives in a second browser tab. If anything stalls for more than ~5 seconds on stage, say _"let me show you the clean run"_ and cut to it instantly. Record it during rehearsal, before code freeze.
4. **If the live model goes off-rails verbally** (says something weird but the cart is right): trust the cart, narrate it — _"the conversation's the surface, this card is the source of truth"_ — and continue. The deterministic cart insulates you from model chatter.

---

### 3. Making the Differentiator Undeniable On Stage

Rubric #1 ("assembles the RIGHT package through conversation") is invisible if the agent just lists items. Make it _screen-recordable_ and _audible_:

- **Visible reasoning chips.** Every add/remove/block renders a one-line "why" inline: _"+2 guest seats — your parents are flying in"_, _"+highlight video — so grandparents abroad can watch"_, _"downgraded photo tier — to fit your 1500 RON ceiling"_. Judges literally watch the right package being assembled with reasons attached.
- **Propose, don't interrogate.** After 1–2 questions the agent presents a _complete_ package to react to, not a checklist. Say it: "two questions in, it proposed a whole package."
- **The live cart is the proof of correctness.** A single reconciled order card animates each delta with the new RON+EUR total. The chat narrates; the card is the source of truth. Read a total off it and note it matches the catalog.
- **Turn rules into delight.** When 4 guests cross the discount threshold, the agent _celebrates the saving_ unprompted. When a rule blocks something (e.g. after-party without 18+ confirmation, or photo book without a photo package), it explains gracefully — showing the rule engine working, not failing.
- **One traceable number, said out loud.** Pick one line (e.g. the −12% video combo: 350 → 308 RON) and say the arithmetic so the audience confirms the card matches the catalog by ear. "Every number on this summary reconstructs from one file."

---

### 4. Deliverables Checklist

#### Repo structure (matches the parallel-lane plan; single source of truth for pricing)

```
graduation-concierge/
├── README.md                      # quickstart, architecture, decisions, trade-offs, deploy button
├── ONE-PAGER.md                   # Star Global adoption pitch (see §4d)
├── conductor.json                 # setup/run scripts, concurrent dev servers
├── src/
│   ├── lib/
│   │   ├── catalog/
│   │   │   ├── catalog.ts          # typed `as const` catalog — THE single source of truth (RON, bani)
│   │   │   └── catalog.test.ts
│   │   ├── pricing/
│   │   │   ├── engine.ts           # pure functions: applyMutation, R1–R13, computeTotals (no LLM)
│   │   │   └── engine.test.ts      # golden-snapshot tests incl. the worked example
│   │   ├── agent/
│   │   │   ├── concierge.ts         # system prompt + ToolLoopAgent
│   │   │   └── tools/*.ts           # addItem/removeItem/setGuestCount/setBudget/applyBundle/confirmOrder
│   │   ├── i18n/                    # EN/RO display labels ONLY — never prices
│   │   └── demo/                    # seeded persona + mock fixtures for DEMO_MODE
│   ├── app/
│   │   ├── api/chat/route.ts        # streamText → toUIMessageStreamResponse (one integration owner)
│   │   ├── (chat)/page.tsx          # useChat + live OrderCard
│   │   └── order/[id]/page.tsx      # read-only shareable summary, ?lang=ro|en
│   └── components/                  # OrderCard, ReasoningChip, ShareDialog (QR)
└── .context/                        # ownership.md, contract.md, integration-log.md, decisions.md
```

#### README must contain (written for an engineer judge _and_ for Star Global)

- **30-second quickstart:** `git clone` → `npm install` → set `.env` (one provider key) → `npm run dev`. Plus a live URL and a **"Deploy to Vercel" button**.
- **Architecture diagram:** the one-liner — _LLM proposes via typed tool calls → deterministic pricing engine disposes → live generative-UI cart → confirmed itemized summary_. State plainly: **the model never does arithmetic.**
- **Decisions & trade-offs (the part CTOs read):**
  - Why deterministic engine over LLM math (rubric #4 / hallucination insurance).
  - Why `needsApproval` confirm-gate (provably can't place a mispriced/unconfirmed order).
  - Why language is purely presentational (cart is language-agnostic; money in integer bani).
  - Why we **deferred** real payments / ACP / live multiplayer sync (48h scoping — framed as roadmap, not omission).
  - Provider strategy: Gateway/LLMok primary + tested fallback array, env-swappable.
- **"How to edit the catalog" section:** change a price or add an SKU in `catalog.ts`, rules auto-apply — the explicit adoption hook.
- **Test story:** pure unit tests for engine correctness (the real rubric-#4 guarantee) + MockLanguageModelV2 tests for tool selection.

#### The hard requirement (do not forget)

The live demo **MUST end in a confirmed, itemized order summary** with a booking reference — it is an explicit deliverable and the natural climax. Verify before code freeze that the golden path reaches `SGA-xxxxx` + full itemized breakdown (line items, discounts, VAT-inclusive total, RON + ≈EUR) every time. The shareable `/order/[id]` link is the clean closing artifact.

#### 4d. Star Global Adoption One-Pager (the EUR 500 angle)

A single polished page (`ONE-PAGER.md`, also a PDF/slide) framed as a deployment proposal, not a hackathon recap:

- **Headline:** _"The conversational booking layer for your graduation season — deployable by editing one file."_
- **The problem it removes:** staff hours spent hand-holding families through the same conversation; bookings that violate rules and trigger refunds; international students lost in a Romanian form.
- **What it does:** assembles the right package through conversation, in EN/RO (and beyond), with prices and rules that **provably** match your catalog, ending in a shareable family-ready summary.
- **Why it's trustworthy:** deterministic pricing engine — zero hallucinated totals — every number on every confirmation reconstructs from your catalog file.
- **Adopt in an hour:** _"Edit `catalog.ts` with your real SKUs and RON prices, set one API key, deploy to Vercel. Next season's booking flow is live."_
- **Business case (quantify):** fewer staff-hours per booking, fewer rule-violation refunds, organic referrals from the shareable link, higher AOV from sensible upsells, and an international-student channel from multilingual support.
- **Roadmap credibility:** real checkout via Stripe / Agentic Commerce Protocol, family co-decision voting, reschedule/modify flow, gown/photo preview imagery — all natural extensions of the same engine.
- **Footer:** live URL, repo link, "built for Star Global Academic at Hack A Ton 2026," contact.

---

## Judging, Scope & Risk

> **⚠️ Scoring rubric updated — see §0.5 F (canonical).** This section maps the **sponsor's 5 wishlist criteria**; the **actual scoring** is the **Track-2 six-criteria weighted rubric** (Working demo 25% with real data, Problem & Impact 20%, Solution & Innovation 20%, Tech & architecture 15%, Pitch 10%, Post-event feasibility 10%). The same build satisfies both — §0.5 F gives the crosswalk. The scope ladder and risk register below stand as written.

This section is the operating contract for the build: it maps every hour of work and every second of stage time to the rubric, draws a hard line between what _must_ ship and what _may_ ship, names the things that can kill us live and how we defuse them, proves that the order summary is correct by construction, and ends with the exact checklist we run before walking on stage.

---

### 1. Rubric Map

The challenge rubric is explicitly priority-ordered, and "assembles the RIGHT package through conversation" is named as **the differentiator**. Every feature below traces to a criterion; if a feature doesn't appear in this table, it doesn't get built before code freeze.

| #     | Judging criterion (rubric order)                                            | Feature / behavior that wins it                                                                                                                                                                                                                                                                               | How we DEMONSTRATE it on stage                                                                                                                                                                                                                                                                                      | Priority                                          |
| ----- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **1** | **Assembles the RIGHT package through conversation** _(THE DIFFERENTIATOR)_ | Concierge that **infers, then proposes a complete tiered package** (Essentials 399 / Classic 949 / Grand 1,749 RON) instead of slot-filling; a **visible "why" reasoning chip** on every add/remove/block ("+2 guest tickets — your parents are flying in"; "+Livestream — so grandparents abroad can watch") | Persona "Andrei, graduating, parents + grandmother flying in from Spain." After 2 short questions the agent proposes the **Classic** package with rationale chips. Judges literally watch the right package assemble itself, narrated.                                                                              | **P0 — Floor**                                    |
| **2** | **UX & naturalness of the conversation**                                    | Streaming responses with typing indicator; **one question per turn, highest-information first**; grounding/reflect-back of stated facts; **live animated itemized cart** (per-line RON + EUR, running total) that mutates in place; quick-reply chips                                                         | Side-by-side chat + live cart card on screen. Each reply streams; the cart animates each delta. No interrogation, no wall of questions, no hidden cost.                                                                                                                                                             | **P0 — Floor**                                    |
| **3** | **Edge cases: mid-chat changes, multiple attendees, discounts**             | **Mutable structured state** (changes mutate, never restart/duplicate); **mid-chat budget pivot** that re-packs to a ceiling; **group-discount threshold celebration** (R5); rule-block recovery (R2/R3/R4/R7/R8) explained conversationally                                                                  | Scripted beats: (a) "make it 8 guests" crosses the **7+ → 15%** tier and the agent celebrates the saving; (b) "actually keep it under 1,500 RON" → engine re-packs, cart re-prices line-by-line live; (c) try to add after-party with no ticket / a hood with no gown → agent explains the rule and offers the fix. | **P0 — Floor**                                    |
| **4** | **Correctness of the order summary vs catalog rules & prices**              | **Deterministic pricing/rules engine** (integer bani, R1–R13) as single source of truth; **LLM never does arithmetic**; final summary rendered from engine state via `Output.object`, never free-typed; **golden snapshot tests**                                                                             | The confirmed itemized summary is reconstructible line-by-line; we can invite a CTO judge to add any number and the total stays exact. The worked example (Classic + 4 guests + after-party, 35-day early-bird → **1,631.15 RON**, VAT 283.09) is a live-runnable golden case.                                      | **P0 — Floor**                                    |
| **5** | **Creativity: multilingual + smart upsells**                                | **Per-message EN/RO mirroring** (cart byte-identical on language switch); **sensible, single, intent-anchored upsells** (video "so family abroad can watch"); held-in-reserve: shareable family QR, Higgsfield gown/photo preview                                                                             | Mid-chat the user types Romanian ("vreau și after-party") → agent continues in RO with RON formatting, cart unchanged. One tasteful upsell accepted. If time: QR hand-off to "mom abroad" rendering the same plan in RO.                                                                                            | **P0 core (EN/RO + upsell); P2 wow (QR/preview)** |

**Pitch ↔ rubric ordering rule:** the live demo hits criteria **in rubric order** — assemble (1), feel natural while doing it (2), throw an edge case (3), land the correct itemized summary (4), then the multilingual/wow flourish (5). Landing on the **confirmed itemized summary** is non-negotiable; it is the explicit deliverable and the emotional climax.

---

### 2. Scope Ladder

Three rungs. We climb **strictly in order** and never start a higher rung until the lower one is green end-to-end. The founder's philosophy is explicit: bulletproof core first.

#### Floor — must-have, bulletproof (climb 100% before anything else)

The product that, if everything else fails, still wins rubric #1–#4 cleanly.

1. Deterministic, **unit-tested** catalog + pricing/rules engine (R1–R13, integer bani, RON primary / EUR display at 5.00).
2. Vercel AI SDK tool-loop concierge: infers → **proposes a tiered package**; tools `addItem / removeItem / setGuestCount / selectBundle / setBudget / applyDiscount / confirmOrder`.
3. **Live itemized cart card** (single reconciled `data-cart` part, stable id, mutates in place; per-line RON+EUR + total).
4. **Visible "why" reasoning** on every change/block.
5. **EN/RO per-message mirroring** (language is presentational; cart is language-agnostic).
6. **Confirm gate** (`needsApproval`) → deterministic itemized summary + booking reference.
7. **Provider strategy with tested fallback** (Gateway/LLMok primary, env-swappable fallback model).

**Floor — Definition of Done (all must be true):**

- [ ] A full golden-path conversation runs end-to-end to a **confirmed itemized summary with a booking ref**, with zero manual intervention.
- [ ] `npm run typecheck && npm test` is **green**, including the pricing-engine golden snapshots (the worked example matches to the ban).
- [ ] The cart total **always equals** the engine total on screen (no divergence between chat narration and the card).
- [ ] At least **three edge cases** work live: a mid-chat quantity change (mutate not duplicate), a discount-threshold crossing (R5), and a rule block with graceful recovery (R2/R3/R4/R7).
- [ ] One EN→RO mid-chat switch keeps the cart **byte-identical**.
- [ ] The provider **fallback** has been verified by killing the primary in a dry run.
- [ ] No path can place an order without exactly **one explicit confirmation** (R13).

#### Target — the complete, polished competitive entry

Floor **plus** the two scoped wows from the vision, plus production polish:

- **Wow #1 — Live mid-chat budget pivot** that re-packs to a ceiling and re-prices the cart line-by-line (pure deterministic engine, low risk). _Build first._
- **Wow #2 — Shareable family booking link + QR**: read-only `/order/[id]` rendering the **same** engine-derived summary, with `?lang=ro|en` language flip. _Build second; start read/add-only, no live multiplayer sync._
- Premium chat UX: streaming, typing indicator, animated cart, clean confirmation screen.
- README written for an engineer judge **and** for Star Global (30s quickstart, architecture diagram, "how to edit the catalog," deploy button).

#### Ceiling — wow, only if the core is truly done

Touch **only** with the Floor + Target locked and rehearsed:

- **Higgsfield gown/photo-style preview** — visually undeniable (#5/#1) but image-latency risk: **pre-cache the hero asset, never call synchronously in the critical path**, graceful skeleton + fallback image.
- **Conversational reschedule/modify** an existing booking by reference (reuses the same engine + grounding patterns).
- Family co-decision "voting" / approve on the shared link.

#### The "stop adding, start polishing" rule (hard gate)

> **At T-minus 6 hours before Sunday-noon code freeze, declare a FEATURE FREEZE.** After that moment: **no new features, no new dependencies, no contract changes.** All remaining time goes to (a) recording the backup demo video, (b) rehearsing the golden path to muscle memory, (c) the 5-minute pitch, and (d) bug-fix only.

Additional in-flight stop rules:

- **If the Floor DoD is not fully green by T-18h, freeze scope at Floor + Wow #1 and cut everything else.** A flawless core + one budget-pivot wow beats five half-working features.
- **A wow may never regress the Floor.** If integrating a wow breaks any Floor DoD item and isn't fixed within 60 minutes, revert the wow.
- **Higgsfield is strictly off the critical path.** It is demoed from a pre-rendered asset or not at all.

---

### 3. Risk Register

Likelihood × Impact on a Low/Med/High scale; ordered by exposure (likelihood × impact). Mitigations are concrete and mostly **pre-staged before stage time**.

| #    | Risk                                                                                                                                  |      Likelihood       |  Impact  | Mitigation (pre-staged + in-the-moment)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------- | :-------------------: | :------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-1  | **Price / rule hallucination** — model recites or computes a wrong RON figure live (kills rubric #4)                                  | High (if unmitigated) | **High** | **Architectural:** LLM only selects catalog items via typed tools; **all** math in the tested engine; final summary via `Output.object` fed engine totals — model formats, never computes. Tool `inputSchema` uses `z.enum` of catalog ids so the model **cannot invent an item**. The cart renders from engine state only. Golden snapshots guard every total.                                                                                                                                                                                                                                                                                                   |
| R-2  | **Live-LLM flakiness** — off-rails reply, refusal, wandering, or a bad tool call in front of judges                                   |         High          |   High   | **Scripted golden path** rehearsed to muscle memory; **demo-mode flag** with a seeded persona; **recorded backup video** of the full flow + wow ready to cut to instantly; system prompt constrains scope + persona; rule violations surface as **structured tool outputs the model recovers from**, not 500s.                                                                                                                                                                                                                                                                                                                                                    |
| R-3  | **Demo-machine / wifi failure** on a conference floor                                                                                 |          Med          |   High   | **Recorded backup video** (primary insurance); test on **venue wifi + phone hotspot**; pre-warm the model connection seconds before going on; local dev server (`next dev`) so we don't depend on a fresh deploy at showtime; demo-mode runs the engine + scripted conversation even on a degraded link.                                                                                                                                                                                                                                                                                                                                                          |
| R-4  | **Provider rate-limit / outage** (LLMok discount endpoint or Gateway)                                                                 |          Med          |   High   | Provider behind a **single env-driven factory**; **Gateway `models[]` fallback array** (e.g. `anthropic/claude-opus-4.8` → fallback) so an outage auto-fails-over; LLMok primary flippable to Gateway with **one env var**; fallback **verified by killing the primary in a dry run** before the event.                                                                                                                                                                                                                                                                                                                                                           |
| R-5  | **Latency** makes the conversation feel robotic (hurts rubric #2)                                                                     |          Med          |   Med    | **Streaming + typing indicator** so perceived latency stays low; consider `claude-sonnet-4.6` for speed if Opus tool-selection latency hurts the flow; pre-warm connection; keep system prompt tight; the cart updates the instant a tool returns, decoupled from token streaming.                                                                                                                                                                                                                                                                                                                                                                                |
| R-6  | **Scope creep** — chasing reschedule + QR + Higgsfield + voice and shipping a shaky core                                              |         High          |   High   | **Scope Ladder + the T-6h feature freeze + the T-18h "freeze at Floor+Wow1" rule.** Every feature must appear in the Rubric Map. Higgsfield and voice are explicitly Ceiling/deferred. Founder reviews scope at each integration checkpoint.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| R-7  | **Merge conflicts from parallel Claude Code agents** (shared types, lockfile churn, the chat route/page)                              |          Med          |   Med    | **Interface-first:** freeze `src/lib/contracts/types.ts` after a serial foundation hour; **one directory per agent** (ownership table in `.context/ownership.md`); **pre-declare all deps** in the foundation commit (forbid ad-hoc `npm install`); the **API route + chat page belong to a single integration owner**; contract changes go through a `.context/contract-changes.md` proposal queue, never direct edits; integrate on a **staging branch every 3–4h** in dependency order, promote to main only when typecheck+tests green. Optional **contract-guard** PR check fails any diff touching the frozen types file unless it's the integration owner. |
| R-8  | **Time overrun** — running past 5:00 or rushing the demo                                                                              |          Med          |   Med    | Pitch scripted to a timer: **15s hook / 30s problem / 30s solution / ~3min demo / ~45s impact**; rehearse with a stopwatch; reserve the last 6h for rehearsal only; a calm complete golden path beats a frantic feature tour.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| R-9  | **Mid-chat change silently fails to recompute** dependent fees/discounts (rubric #3 directly tests this)                              |          Med          |   High   | **Stable line-item ids → mutate, never append**; every mutation tool re-runs `engine.apply()` and returns the **full recomputed cart**; discount order R10 enforced in one place; dedicated tests for "6→8 guests crosses R5 tier" and "drop gown cascades the hood (R3)".                                                                                                                                                                                                                                                                                                                                                                                        |
| R-10 | **Multilingual breaks pricing** or uses wrong RO conventions (cedilla, US date/number formats, informal "tu")                         |          Med          |   Med    | Money + rules **language-agnostic**; translate only display labels at the edge; `Intl.NumberFormat('ro-RO', {currency:'RON'})`, NFC + **comma-below ș/ț (U+0219/U+021B)**, default **formal "dumneavoastră"**; RO strings native-checked before code freeze; whitelist tested languages (EN/RO core).                                                                                                                                                                                                                                                                                                                                                             |
| R-11 | **Persistence gap** — judge's browser disconnects mid-stream and the confirmed order isn't saved (breaks the shareable link / reload) |          Low          |   Med    | `onFinish` + non-awaited `consumeStream()` keyed by chat id so a disconnect still records the order; `validateUIMessages()` on reload of persisted threads.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| R-12 | **Over-confirming / pushy upsell** reads as a sales bot (hurts #2/#5)                                                                 |          Low          |   Med    | Implicit confirmation during collection, **exactly one explicit confirm** before placing (R13); **one upsell at a time, intent-anchored, frictionless decline**; post-confirmation is the only legitimate second upsell window.                                                                                                                                                                                                                                                                                                                                                                                                                                   |

---

### 4. Correctness Strategy — how we GUARANTEE the summary matches catalog rules

Correctness (rubric #4) is won **by construction**, not by hoping the model is careful. Four layers:

**Layer 1 — Single source of truth.** Prices live in exactly one place: the catalog seed (`src/lib/catalog/catalog.ts`, integer **bani**). i18n holds display strings only — **never numbers**. EUR is derived display-only: `eur = round(bani / 100 / 5.00)`. So a price can never desync between languages, the cart, and the summary.

**Layer 2 — LLM proposes, engine disposes.** The model selects catalog ids via `z.enum` tool inputs and **cannot invent an item or a price**. Every cart-mutation tool calls `engine.apply(cart, mutation)` and returns the **full recomputed cart**. The final summary is produced with `generateText + Output.object(Zod)` **fed the engine's already-computed totals** — the model formats/translates, it does not do arithmetic. Nothing numeric is ever free-typed.

**Layer 3 — Deterministic rules engine** implementing R1–R13 in pure, tested TypeScript with a fixed order of operations (R10): `resolve_bundles → R5 (group guest) → R6 (photo+video combo) → subtotal → R9 (early-bird) → derive_vat`. Rule violations return **structured outputs** the model explains conversationally (e.g. "after-party needs a ceremony ticket first"), enabling graceful recovery for rubric #3.

**Layer 4 — Tests (the real guarantee):**

- **Golden snapshot tests** — fixed carts → exact expected `BookingSummary` (RON + EUR + embedded VAT, line-by-line). These are the proof for rubric #4 and the cross-lane drift alarm.
- **MockLanguageModelV2 tool-selection tests** — scripted conversations assert the model picks the **right tools** (`ai/test` + `simulateReadableStream`), independent of any live provider.

**Minimum golden eval suite (must all pass before code freeze):**

| Case                         | Cart                                                                              | Expected (canonical)                                                                                               | Rules exercised                                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| GC-1 Worked example          | Classic bundle + 4 à-la-carte guests + after-party ×3 (graduate+2), 35 days early | **163,115 bani = 1,631.15 RON** (≈326 EUR), VAT **28,309 bani ≈ 283.09 RON**                                       | Bundle resolve, R5 (4–6 → 10%), R4 after-party cap, **R6 suppressed** (video owned by bundle), R9 early-bird, R12 |
| GC-2 Bundle integrity        | Each bundle alone                                                                 | Essentials **39,900** (save 51), Classic **94,900** (save 151), Grand **174,900** (list **213,000**, save **381**) | Bundle prices + verifiable list sums                                                                              |
| GC-3 Group tiers             | 3 / 6 / 8 standard guests                                                         | 0% / 10% / **15%** on the guest line                                                                               | R5 thresholds (front-row excluded)                                                                                |
| GC-4 Photo+video combo       | Photo Standard + Video Highlight à-la-carte                                       | **−12% on the video line only**, not stacked with any bundle                                                       | R6                                                                                                                |
| GC-5 Early-bird              | Any à-la-carte cart confirmed 30+ days out                                        | **−5% on subtotal** after R5/R6, before VAT presentation                                                           | R9, R10 ordering                                                                                                  |
| GC-6 Rule blocks             | After-party w/o ticket; hood w/o gown; photo book w/o photography                 | All blocked with structured reason + offered fix; removing gown **cascades** hood removal                          | R2, R3, R4, R7                                                                                                    |
| GC-7 Guest cap               | 11 guests (standard + front-row)                                                  | Blocked at >10, lead-capture/waitlist offer                                                                        | R8                                                                                                                |
| GC-8 Mutation idempotency    | "6 guests" then "make it 8"                                                       | Quantity **mutates**, no duplicate line; R5 tier recomputes 10%→15%                                                | R11, mid-chat change                                                                                              |
| GC-9 Tier exclusivity        | Select Photo Basic then Photo Premium                                             | Second tier **replaces** first; same for video; guest is `EXTRA_GUEST` xor `GUEST_FRONT_ROW`                       | R11                                                                                                               |
| GC-10 VAT derivation         | Any total                                                                         | `vat = round(total − total/1.21)`, prices VAT-**inclusive**, never added on top                                    | R12, VAT presentation                                                                                             |
| GC-11 Code-switch invariance | Build cart in EN, switch to RO, switch back                                       | Summary object **byte-identical**; only display labels/format change                                               | Multilingual + #4                                                                                                 |

These run in CI on the integration branch so any cross-lane price drift trips the instant it merges.

---

### 5. Pre-Demo Checklist

Run top-to-bottom in the final hours; nothing on stage is improvised.

**T-6h — Feature freeze declared. No new code beyond this except bug fixes.**

**Build & correctness**

- [ ] `npm run typecheck` clean.
- [ ] `npm test` green, **all 11 golden/eval cases (GC-1…GC-11) passing**.
- [ ] Worked example (GC-1) reproduced **live in the running app** → 1,631.15 RON, VAT 283.09.
- [ ] Cart total on screen == engine total on every step (no divergence).
- [ ] No path places an order without one explicit confirmation; booking reference generated.

**Conversation & UX**

- [ ] Golden-path script rehearsed end-to-end to **muscle memory** (exact persona, exact keystrokes).
- [ ] Three edge cases trigger on cue: 6→8 guests (R5 celebration), budget pivot under 1,500 RON (re-price live), rule block + recovery.
- [ ] EN→RO mid-chat switch keeps the cart byte-identical; RO uses correct **ș/ț** glyphs, RON-after-number format, formal register.
- [ ] One upsell accepted naturally; decline path is frictionless.
- [ ] Streaming + typing indicator visibly smooth; cart animates each delta.

**Providers & infrastructure**

- [ ] Primary provider live; **fallback verified by killing the primary** in a dry run.
- [ ] Env vars set for the demo machine; keys valid; LLMok/Gateway flip is one env var.
- [ ] Connection **pre-warmed** seconds before going on.
- [ ] Tested on **venue wifi AND a phone hotspot**.

**Wow features (Target / Ceiling — only if green)**

- [ ] Shareable `/order/[id]` link + **QR** renders the same summary; `?lang=ro` flip works.
- [ ] Higgsfield preview (if used) is a **pre-rendered cached asset** — never a live synchronous call; fallback image in place.

**Insurance & pitch**

- [ ] **Backup demo video recorded** (full golden path + both wows), playable offline, instantly cuttable-to.
- [ ] Demo-mode flag tested (seeded persona, runs on a degraded network).
- [ ] 5-minute pitch rehearsed **with a stopwatch**, lands under 5:00 (15s hook / 30s problem / 30s solution / ~3min demo / ~45s impact).
- [ ] Demo **ends on the confirmed itemized order summary** — the explicit deliverable and the emotional close.

**Deliverables & adoption angle**

- [ ] README: 30s quickstart, architecture diagram, **"how to edit the catalog,"** env/provider setup, deploy button.
- [ ] Repo clean; live URL reachable.
- [ ] Q&A prep ready: why pricing is deterministic, how hallucinated totals are prevented, how multilingual works, how the catalog is maintained, what production hardening (real payments / ACP) looks like — framed as the deliberate roadmap.

---

# Appendix A — Adversarial Review: Findings & Resolutions

A skeptical hackathon-judge + staff-engineer agent reviewed the assembled draft. Verdict: **10x = true · feasible in 48h = true.** It independently re-derived the catalog arithmetic (all three bundle list-sums, all three savings, and the GC-1 worked example) to the ban. Its concerns are listed verbatim below; each is resolved by the corresponding **Locked Decision (§0)**.

> **Reviewer summary.** This is an exceptionally strong, judging-optimized plan — among the best hackathon plans I have reviewed. The central architectural bet ("LLM proposes via typed tool calls, deterministic engine disposes") is exactly right and directly wins the highest-weighted, hardest-to-fake criterion (#4 correctness) while de-risking the most common live-demo failure (hallucinated prices). The catalog arithmetic is internally consistent and verifiable: I independently confirmed all three bundle list-sums (Essentials 45000, Classic 110000, Grand 213000 bani), all three savings (51/151/381 RON), and the full GC-1 worked example to the ban (163,115 bani / 1,631.15 RON, VAT 28,309). The rubric mapping is disciplined and the scope ladder with hard freeze gates is mature. It is genuinely 10x in framing (a vertical 'regret-free concierge' with a deterministic trust artifact + shareable family QR) and the core is shippable in the window. BUT it is NOT internally airtight: there are two incompatible definitions of the frozen contract types across sections (a fatal flaw for a freeze-then-fan-out parallel strategy), the live demo script contains a logic gap (adds 480 RON of after-party immediately after a budget cut, never collects gown size before confirming, and relies on a STAR10 promo code the engine has no rule for), a 1-ban VAT rounding error in the printed README summary, an undecided rounding mode (banker's vs half-up), a self-contradictory early-bird rule, and a track-count contradiction (4 lanes vs 6 tracks vs 'cap at 3-4'). None of these sink the concept; all are fixable in the foundation hour. The demo, executed as written but with the fixes below, would be a top-3 contender and a credible adoption-prize winner.

## Contradictions found (now resolved)

- FATAL FOR THE FREEZE: The 'frozen contract' types.ts is defined two incompatible ways. Architecture section: Money={bani,ron,eur}, LineItem={lineId,itemId,qty,source,meta}, CatalogItemId union, Cart has chatId+lines. Execution Foundation commit: Money={bani,ron,eurApprox}, LineItem={sku,label,unitPriceBani,lineSubtotalBani,discountBani,ruleId,why}, Sku (not CatalogItemId), CartItem={sku,qty,size,isFrontRow}, Cart={items,...} with no chatId. These cannot both be the single frozen file. If lanes are seeded from different sections, every merge breaks.
- Demo script Turn 4 cuts budget to <1500 RON, then Turn 5 immediately ADDS 480 RON of after-party — tonally contradicts the budget pivot the founder just demoed, and pushes the total to ~1,449 RON (only barely under the ceiling). Reads as the agent ignoring the just-set budget.
- Demo script never collects gown size before confirmOrder in Turn 6, but the Floor DoD and R-sizing rule require gown size at checkout. The on-stage golden path as written violates the plan's own pre-confirm checklist.
- STAR10 discount code: edge-case section and applyDiscountCode tool describe a promo that 'stacks after other discounts on subtotal', but R10's deterministic order of operations has no promo-code step and the seed discounts[] has no STAR10. The engine cannot deterministically price what the script promises.
- Early-bird R9 text contradicts itself: 'does not reduce a bundle's already-discounted price below its bundle price' vs 'early-bird applies to bundles alike on the subtotal'. GC-1 applies R9 to the entire subtotal including the bundle, making the no-reduce clause dead. Pick one and delete the other.
- Track count: Vision/Architecture say FOUR lanes (A-D + Foundation); Execution §2 defines SIX tracks (A-F); pitfalls/R-7 advise capping at 3-4 concurrent for a solo founder. Three different numbers.
- README printed summary VAT = 182.86 RON is arithmetically wrong; correct embedded VAT for a 1,053.55 total is 182.85 (off by one ban).
- '48h' framing: Friday ~18:00 kickoff to Sunday-noon freeze is ~42h of build, not 48h. The hour labels are internally consistent with 42h but the headline oversells the window by ~6h.

_Resolutions: D1 (contract), D3 (early-bird), D4 (promo), D6 (track count), D2 (VAT/rounding), D9 (naming), D10 (window), plus the corrected demo script in §Demo._

## Gaps found (now closed)

- Rounding mode is never pinned. Spec says 'half-up' but all worked examples were computed with banker's rounding. JS Math.round is half-up-toward-+Inf (differs from both on negatives/.5 of even). The engine must define ONE rounding function and the golden snapshots must be generated from it, or cross-lane drift is guaranteed.
- R8 guest cap (max 10/graduate): unspecified whether bundle-included guests count toward the cap and toward the R5 4/7 thresholds. GC-1 implies bundle guests do NOT count toward R5 but the cap behavior is undefined — a judge poking '8 a-la-carte guests on top of the Grand bundle's 4' will expose it.
- optimizeForBudget (Wow #1, the jaw-drop) is the least-specified critical function. No definition of the value function, swap ordering, tie-breaking, or guarantee that it returns a fully re-validated BookingSummary (re-checking R6 eligibility after dropping a photo tier). This is the single highest-risk piece of 'deterministic' code and needs golden tests of its own before it goes on stage.
- No persistence decision is actually made — 'in-memory Map (dev) | Vercel KV | SQLite' is left open. For a live demo with a shareable /order/[id] link that must survive a page load on a second device, in-memory Map on a serverless deploy will lose state between lambda invocations. Either pin a single durable store or run the demo on a single long-lived dev server and SAY SO.
- Model IDs are aspirational/unverified: 'claude-opus-4.8', 'gpt-5.5', 'gemini-3.1-pro-preview' are written from assumption. Plan correctly says fetch from Gateway /v1/models at build — but the founder must actually verify the LLMok AMBASADA26 endpoint and at least one fallback authenticate BEFORE fan-out, not discover at H0.
- No defined behavior for the AFTER_PARTY guestCount basis (bundle+a-la-carte vs a-la-carte only) for the qty<=1+guestCount rule.
- Effort under-budgeted for the differentiator: the system prompt + tool-selection behavior (rubric #1, highest weight) gets one founder pass; prompt iteration to reliably 'propose a complete tiered package after 2-3 turns' across EN/RO is empirically finicky and deserves a dedicated rehearsal/eval loop, not a slot.
- No fallback plan if golden snapshots are RED at an integration window — the plan gates promotion on green tests but doesn't say what to cut/revert if the engine itself is the failing lane (the one thing nothing else can route around).

_Resolutions: D2 (rounding), D5 (optimizeForBudget spec + tests), D7 (cap/threshold), D8 (persistence + provider/model verification at H0), D11 (RED-engine fallback), and the dedicated prompt eval loop noted in §Execution._

## Reviewer top fixes (folded into §0 Locked Decisions)

1. RECONCILE THE CONTRACT TO ONE FILE before fanning out. Pick the Architecture-section shape (richer: lineId/source/meta, Money.eur) OR the Execution shape (sku/label/why), write it once into src/lib/contracts/types.ts, delete the other from the plan, and make .context/contract.md quote that exact file. This is the highest-leverage fix — the entire parallel strategy depends on it.
1. PIN THE ROUNDING FUNCTION. Define one roundBani() (recommend explicit ROUND_HALF_UP via integer math, not Math.round/banker's) in the engine, regenerate ALL golden snapshots from it, and fix the README summary VAT to the value the chosen function produces (182.85 with the current numbers). Make a golden test assert the rounding mode on a .5 boundary.
1. FIX THE LIVE DEMO SCRIPT: (a) move the after-party add BEFORE the budget pivot (or drop it) so the agent never adds 480 RON right after the user caps spend; (b) collect gown size in Turn 5/6 before confirmOrder so the on-stage path satisfies the DoD; (c) either seed STAR10 into the engine's discounts[] + R10 order-of-operations and snapshot it, or cut the promo code from both the script and the edge-case section. Re-verify every printed number end-to-end after the edit.
1. RESOLVE THE EARLY-BIRD R9 CONTRADICTION: delete the 'does not reduce a bundle below bundle price' clause (GC-1 already applies R9 to the whole subtotal) OR exclude the bundle line from R9 and recompute GC-1. State the chosen behavior in one sentence and snapshot it.
1. SPECIFY optimizeForBudget AS A FIRST-CLASS, TESTED FUNCTION: define the value/priority ordering for swaps, require it to return a fully re-validated BookingSummary (re-evaluating R6/R9 after every swap), and add 2-3 golden tests (e.g. 'cap at 1500 with photo+video present' must produce a deterministic, reproducible cart). Do not put it on stage until those tests are green — it is the jaw-drop and currently the least-defined code.
1. DECIDE THE TRACK COUNT AND THE OVERNIGHT WINDOWS: collapse to FOUR lanes (Engine+Catalog merged as Lane A since they co-evolve, Agent+Tools+Route Lane B/D, UI Lane C, i18n+Demo+Share Lane folded into owners) matching the 'cap at 3-4' advice; and move the 04:00 integration window to a realistic morning slot — a solo founder cannot staff a 00:00 merge, a 04:00 merge, a 10:00 merge, and demo sharp. Reframe the headline as '~42h to freeze' honestly.
1. SPECIFY R8 CAP + R5 THRESHOLD INTERACTION WITH BUNDLE GUESTS in one explicit rule sentence (recommend: bundle-included guests count toward the R8 cap but NOT toward R5's 4/7 thresholds, consistent with GC-1) and add a golden test at the boundary.
1. VERIFY PROVIDERS AND PERSISTENCE AT H0, NOT LATER: authenticate the LLMok AMBASADA26 endpoint + one Gateway fallback and fetch real model IDs from /v1/models in the foundation hour; and pin ONE persistence story for the demo (recommend a single long-lived `next dev` server with an in-memory store for the demo machine, explicitly NOT serverless, so /order/[id] survives the QR scan), documenting it as a deliberate demo-mode choice.

## Residual risks to watch on the day

- The differentiator (rubric #1) depends on LLM prompt behavior that is the least-tested, least-parallelizable part of the plan; if the model fails to 'propose a complete tiered package' reliably across EN/RO under time pressure, the demo's central claim weakens even though the engine is perfect. Mitigation exists (MockLanguageModelV2 tool-selection tests, demo-mode) but the prompt itself needs a dedicated eval loop, not a single pass.
- optimizeForBudget going on stage under-specified is the biggest live-demo correctness risk: a deterministic-looking re-pack that produces a different cart on the actual stage run than in rehearsal would directly undercut the 'I'd bet the prize on that number' line.
- Solo founder as sole integration bottleneck across 5 windows (two overnight) with no buffer for a RED engine lane: if Lane A (the engine) is the failure, nothing else can route around it and the whole core stalls. The plan's 'cut Wow first' rule doesn't help when the floor itself is blocked.
- The two incompatible contract definitions, if not caught before fan-out, cause a near-total merge failure at the first integration window — exactly the merge-hell the plan is otherwise well-architected to avoid.
- Naming collision (Classic bundle vs Classic/PHOTO_STANDARD tier) plus the budget-pivot-then-add-after-party sequence could read on stage as the agent being inconsistent, hurting the #2/#3 perception even though the math is valid.
- Higgsfield/image preview, even held in reserve, is a tempting time-sink at 02:00; the plan gates it correctly but a tired solo founder is the weak link in enforcing that gate.
- Live-provider latency for Opus-class tool-loop turns on conference wifi could make the conversation feel sluggish (hurts #2); the plan's mitigation (Sonnet for speed, pre-warm, streaming) is sound but should be decided BEFORE rehearsal, not on stage.

---

# Appendix B — Research Basis

This plan synthesizes six parallel research streams:

- Industry standards & best practices for conversational booking / chat-to-order experiences (applied to the Graduation Concierge hackathon build)
- Architecture for a correctness-critical conversational order/cart agent (Graduation Concierge) on Next.js + Vercel AI SDK v5/v6
- Multilingual conversational booking agent (EN/RO and beyond) for the "Graduation Concierge" hackathon — localization & multilingual-NLP best practices on Next.js + Vercel AI SDK
- How to win the "Graduation Concierge" challenge at Hack A Ton 2026: judge psychology, demo storytelling, rubric optimization, failure-mode avoidance, and the Star Global adoption angle
- 10x reframe and ranked WOW features for the "Graduation Concierge" conversational booking agent (Hack A Ton 2026, Star Global Academic)
- Orchestrating parallel Claude Code agents (via Conductor) for a solo founder's 48h "Graduation Concierge" hackathon build, without merge hell

_Method: 14 agents — 6 research streams (industry standards via web search where available) → canonical catalog + product vision → 5 drafted sections → 1 adversarial completeness/feasibility critic. ~690k tokens. Source: Hack A Ton 2026 challenge brief + hackathon site; Star Global Academic public profile (login-walled, so the catalog is a realistic, rule-rich reconstruction grounded in the brief's named items)._
