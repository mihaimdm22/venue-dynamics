# W04 — Real Catalog v2 Seed

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I1). This brief's scope is built and on `main`.
> **Evidence:** `packages/catalog/src/{items,venues,artists,photo-locations,config}.ts` hold real Star Global data (Forward Music Agency artist fees, banquet price bands — not lorem); `packages/db/src/seeder.ts` seeds them.
> **Demo gap:** none for this brief (`artists.ts` real fees are stored; engine wiring is M1, not W04). See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 1 (parallel).** · **Depends on:** W01 (contracts, DB schema) · **Blocks:** W03 (engine reads this), W05 (agent tools reference catalog ids).
> The demo's single biggest edge: real Star Global numbers on screen, zero hallucination.

## README

**Context.** `packages/catalog` is the **only** place numbers live. The engine imports it; i18n
holds display strings only. Today the package is a stub. It must hold Star Global's real 2025
catalog v2 as a typed `as const` object, Zod-validated, covering ceremony packages, extras,
albums, venues, photo locations, artists, and threshold rules. The DB seed writes this catalog to
Neon so the demo runs against live data. Getting the right numbers on screen is the single
highest-weighted demo criterion (Working demo 25%).

**Goal.** Encode the full real Star Global catalog v2 — integer bani internally, VAT-inclusive RON,
EUR display rate 5.0 — plus a Zod schema and an idempotent DB seed.

**Scope (you own these, exclusively):**

- `packages/catalog/src/**` — all catalog source files.
- `packages/db/src/seed.ts` — the DB seed that writes catalog to Neon.

**Out of scope / do NOT touch:** `packages/core` (W03 imports your data and computes prices —
never do arithmetic here), `packages/contracts` (W01 — types come from there; propose additions
via `.context/contract-changes.md`), `packages/db/src/schema.ts` (W01), any `apps/web` file, any
other lane's package.

**Deliverables.**

1. **Ceremony packages per graduate** — `BASE` 10_000 bani (100 RON), min 25/class; `EXPERT`
   20_000 bani (200 RON), min 20; `VIP` 26_000 bani (260 RON), min 20; Outdoor add-on 8_000 bani
   (80 RON). Store as integer bani with `minParticipants` and `outdoorAddonBani` fields.
2. **Per-grad / per-class extras** — tocă print 9_000 bani, tocă hand-painted 20_000; capac custom
   10_000; buchete diriginți 10_000; candy bar 5_000/grad; producție robă 7_000/grad; ecran LED
   3_000/grad; fireworks/confetti 3_000/grad; prosecco stand 4_000/grad; chiavari chair 1_500/buc.
3. **Albums** — Oferta I 11_000 bani/grad, Oferta II 14_000 bani/grad; plush cover extra 6_000,
   leather extra 10_000, canvas extra 7_000. Min 20 grads per album order.
4. **Banquet venues (per-person bani)** — standard band (Porto del Sole, Del Mar Ballroom, Black
   Sea Horses, The View, Imago, Colonadelor, B'Arca) 54_000–58_000; premium band (Ego Ballroom,
   Grand Melody, Le Diplomatic, Miraj by the Lake) 60_000–75_000; clubbing/beach (Fratelli, Zoom
   Beach, Neversea Beach) with afterparty-at-sunrise add-on minimum 5_000/grad extra.
5. **Threshold rules data** — structured objects: `{ minHeadcount: 150, unlock: 'liveBand' }` and
   `{ minHeadcount: 200, unlock: 'nationalArtist' }`, consumed by the engine (W03).
6. **26 photo-session locations** with real conditions — include: Crama Rasova (Mon–Fri
   10:00–17:30, 75 RON/pers = 7_500 bani), Forest M (min 50/grad), Neversea Beach (from Jun 1,
   min 30/grad), Delfinariu (daily 9:30–16:00, 2 RON/pers = 200 bani); plus Perryland, Restaurant
   1896, Sandalandala, Zoom Beach, La Scoica Land (Mamaia), Ruby Fish, Club Nautic Pinguin
   (Mamaia); and public/free spots Ovidius Park, Santa Maria Bay, Parcul Tăbăcăriei, Faleza
   Cazino, Portul Tomis, Cheile Dobrogei. Each entry has: `id`, `nameEn`, `nameRo`,
   `feePerPersonBani` (0 for free), `minParticipants`, `availabilityWindow` (nullable),
   `operatingHours` (nullable), `starGlobalIntermediated: true` (no extra fee), `city`.
7. **National-artist roster** (Forward Music) with `feeEurBani` (EUR × 100 for bani in EUR
   denomination — multiply by `eurDisplayRate` at display time, never at storage time): INNA
   2_200_000; Carla's Dreams / The Motans / Irina Rimes 1_200_000–1_500_000; Parazitii 1_200_000;
   Grasu XXL / Puya 1_000_000; Minelli 900_000; Iuliana Beregoi 850_000; Antonia / Alina Eremia /
   Nicole Cherry 750_000; Guess Who / La Familia 700_000; Mira 650_000; Feli / Randi 600_000;
   Speak 500_000; small DJ/band 80_000–250_000. Each artist: `id`, `nameDisplay`, `feeEurBani`,
   `tier: 'national' | 'regional' | 'dj'`.
8. **EN/RO display names** on every item; Zod schema (`CatalogSchema`) validates the entire catalog
   object at module load (throw at import time if invalid); `eurDisplayRate: 5.0`, `vatRatePct: 21`
   exported as constants.
9. **`packages/db/src/seed.ts`** — reads the catalog, upserts all rows into the Neon tables defined
   by W01's schema; idempotent (on-conflict do update); logs a summary count; exits cleanly.

**Definition of done.** Catalog typed + Zod-valid (validates at import); `pnpm db:seed` runs
against Neon without error; every number matches the 10x plan §0.5 C exactly; W03's golden tests
pass against this catalog data; `pnpm verify` green; PR open.

**Rubric tie-in.** Working demo on real data 25% — this is the biggest single edge in the demo.

**Key references.** 10x plan §0.5 C (C1–C6) + §"Data model" in
`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`; current
`packages/catalog/src/index.ts`; `packages/contracts/src/index.ts` (types you implement against);
`00-MASTER-PLAN.md` Appendix canonical numbers.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Real Catalog v2 Seed lane (W04) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W04-real-catalog-v2-seed.md,
the current packages/catalog/src/index.ts and packages/contracts/src/index.ts, and 10x-plan
sections §0.5 C (C1–C6) and §"Data model" in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: replace the catalog stub with the full typed Star Global 2025 catalog v2 as an `as
const` object validated by a Zod schema (CatalogSchema) that throws at import time if invalid.
Then write packages/db/src/seed.ts to upsert all catalog data into Neon idempotently. All prices
are integer bani. The EUR display rate is 5.0 (a constant — never used for arithmetic in this
package). VAT 21% is already embedded in the RON prices; store them as-is. Never compute derived
prices here — that is packages/core's job exclusively.

Deliverables in scope:
- Ceremony packages: BASE 10_000 bani (min 25), EXPERT 20_000 (min 20), VIP 26_000 (min 20),
  outdoor add-on 8_000.
- Per-grad extras: tocă print 9_000, hand-painted 20_000, capac 10_000, buchete diriginți 10_000,
  candy bar 5_000, producție robă 7_000, ecran LED 3_000, fireworks/confetti 3_000, prosecco 4_000,
  chiavari 1_500.
- Albums: Oferta I 11_000/grad, Oferta II 14_000/grad; extras plush +6_000, leather +10_000,
  canvas +7_000. Min 20 grads.
- Banquet venues with per-person bani and band tier (standard 54_000–58_000, premium 60_000–75_000,
  clubbing/beach with afterparty-sunrise add-on minimum 5_000/grad).
- Threshold rules: liveBand at >=150, nationalArtist at >=200.
- 26 photo-session locations with conditions (Crama Rasova Mon-Fri 10:00-17:30 7_500 bani/pers,
  Forest M min 50/grad, Neversea Beach from Jun 1 min 30/grad, Delfinariu daily 9:30-16:00 200
  bani; plus Perryland, Restaurant 1896, Sandalandala, Zoom Beach, La Scoica Land, Ruby Fish,
  Club Nautic Pinguin; free public spots: Ovidius Park, Santa Maria Bay, Parcul Tăbăcăriei,
  Faleza Cazino, Portul Tomis, Cheile Dobrogei). starGlobalIntermediated: true on all (no extra
  fee).
- National-artist roster (Forward Music) with feeEurBani: INNA 2_200_000, Carla's Dreams /
  The Motans / Irina Rimes 1_200_000–1_500_000, Parazitii 1_200_000, Grasu XXL / Puya 1_000_000,
  Minelli 900_000, Iuliana Beregoi 850_000, Antonia / Alina Eremia / Nicole Cherry 750_000,
  Guess Who / La Familia 700_000, Mira 650_000, Feli / Randi 600_000, Speak 500_000, small DJ/band
  80_000–250_000.
- EN/RO display names on every item.
- Zod CatalogSchema validates the whole object at import.
- packages/db/src/seed.ts upserts all rows, idempotent, logs count summary.

Anti-merge-hell rules:
- packages/contracts is FROZEN — if you need a new type, append the proposal to
  .context/contract-changes.md and use a local type until W01 applies it.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init).
- Do not edit packages/core or any other lane's files.
- Money is integer bani and packages/core is the ONLY place prices compute — no arithmetic here.
- Import only @venue/contracts + your lane's dirs + declared deps.

Workflow: (1) restate your scope in one paragraph; (2) write your implementation plan to
docs/superpowers/specs/w04-plan.md; (3) run /autoplan docs/superpowers/specs/w04-plan.md and
apply approved decisions; (4) implement — catalog object first, Zod schema, then seed.ts — keep
`pnpm verify` green throughout; (5) verify: `pnpm db:seed` runs clean, W03's golden tests pass,
`pnpm verify` green — show evidence; (6) run /ship to open a PR to main. Call out any catalog
number discrepancies you find vs the 10x plan §0.5 C in your PR description.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs; confirm the canonical numbers against the 10x plan §0.5 C.
2. **Plan** — `docs/superpowers/specs/w04-plan.md` (catalog structure, Zod schema design, seed strategy).
3. **Review** — `/autoplan docs/superpowers/specs/w04-plan.md`; apply approved decisions.
4. **Build** — catalog `as const` object → Zod validation → seed.ts upsert; keep `pnpm verify` green.
5. **Verify** — `pnpm db:seed` runs clean; W03's golden tests pass against this data; `pnpm verify` green; show evidence.
6. **Ship** — `/ship`; PR to `main`. Note any number discrepancies vs §0.5 C for the integrator.
