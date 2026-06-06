# A1 — PDF Extraction Pipeline

> **Computer A · Wave 1.** · **Depends on:** F1 (the `extractions` staging table + the catalog tables it stages toward) · **Owns:** a new extraction lib (e.g. `packages/ai/src/extract.ts`, or a small `packages/extract` if cleaner) and `apps/web/src/app/api/admin/extract/**` (new route).

## README

**Context.** A vendor (Star Global) has its 2025 offers as PDFs. The supply side of the two-sided
demo is: **upload a vendor PDF → extract it into structured rows → stage them for admin review →
publish to the live catalog**. A1 is the extraction step. The targets are the **existing Zod
schemas** in `packages/catalog/src/schema.ts`: `packageSchema`, `artistSchema`, `banquetVenueSchema`,
`photoLocationSchema`, `catalogItemSchema`. The staging destination is F1's new `extractions` table
(`status='pending'`). **Critical real-world constraint:** of the 5 source docs, four have a text
layer but **`Toci personalizate` (`knowledge/Toci_personalizate_CNMB_2025.txt`) originates from a
SCANNED image with no text layer** — so plain text parsing is insufficient. Extraction must be
**multimodal** (send the PDF/page images to a vision-capable LLM). A2 (admin chat) consumes what you
stage; F1 owns the table and the catalog read path; you never publish — you stage.

**Goal.** Upload a vendor PDF → a **multimodal LLM** (OpenRouter, Claude vision) extracts structured
rows **validated against the existing Zod schemas** → write to the `extractions` staging table with
`status='pending'`. Never auto-publish; low-confidence rows are flagged for review.

**Scope (you own these, exclusively):**

- A new extraction lib — `extractOffer(file) → { kind, rows }` (the spec's interface). Put it in
  `packages/ai/src/extract.ts` (lane `packages/ai` is the LLM lane) or a small new additive package
  if cleaner; do not bury it in an unrelated lane.
- `apps/web/src/app/api/admin/extract/**` — a new route (or server action) that accepts a PDF + a
  `kind` and returns/stages the extracted rows.

**Out of scope / do NOT touch:** F1's `schema.ts` / migrations (you WRITE to the `extractions` table
F1 created; you do not alter it), `packages/catalog/src/schema.ts` (you IMPORT those Zod schemas as
the output contract; you do not edit them), `packages/core` (no pricing — you extract data only),
the admin UI + admin agent (A2 owns `(admin)/admin/**` and the write-tools that publish), the
director concierge / chat route (B1). You **stage** to `extractions`; **A2 reviews and publishes**.
Do not edit `packages/contracts` (FROZEN).

**Deliverables.**

1. **Extract route / action** accepting a **PDF + a `kind`** (`package` | `artist` | `venue` |
   `photo_location` | `item`), with the `kind` either admin-selected or auto-detected from the doc.
   Route lives at `apps/web/src/app/api/admin/extract/**`.
2. **The multimodal LLM call** — send the PDF (page images for the scanned path) to a vision-capable
   model via OpenRouter (reuse `packages/ai/src/provider.ts` patterns), with the **target Zod schema
   as the output contract** (the matching `packages/catalog/src/schema.ts` schema for the `kind`).
   Use the AI SDK structured-output path against that schema so the model returns typed rows.
3. **Validate + stage** — parse the LLM output against the Zod schema; write the result to the
   `extractions` table (`sourceName`, `kind`, `rawJson`, `status='pending'`). **Never auto-publish**
   — staging only; the raw LLM output is preserved in `rawJson` for admin correction (design spec §6).
4. **Golden test** — the FWD artist roster text (`knowledge/FWD_OFERTA_ARTISTI_[09-2024].txt`)
   extracts to known rows, asserting at least **INNA → 22000 EUR** and **Antonia → 7500 EUR** (fees
   in euro, stored as `feeEurCents` = EUR×100 per `artistSchema`); **plus a scanned-PDF path that
   returns rows** (the `Toci personalizate` source). Mock the LLM (deterministic fixture output) so
   the test runs offline — assert the validate-and-stage pipeline, not live model quality.
5. **Low-confidence → flagged for review** — when the model signals low confidence (or validation is
   partial), stage the row(s) but mark them for review so A2 surfaces them; never silently drop or
   auto-trust a shaky price.

**Definition of done.** `extractOffer` validates LLM output against the catalog Zod schemas and
stages to `extractions` (pending, never published); the golden artist-roster test asserts INNA 22000
/ Antonia 7500 and the scanned path returns rows; low-confidence rows are flagged; `pnpm verify`
green; only owned files changed; PR open to `main` (not auto-merged), noting the `extractions` rows
A2 will consume.

**Rubric tie-in.** Solution & Innovation 20% + Post-event feasibility 10% (multimodal extraction of a
real scanned vendor PDF is the supply-side wow + the "onboard any venue" feasibility story).

**Key references.** Design spec `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`
§4 (A1), §5 step 1, §6 (extraction failures / low confidence), §8 (A1 testing), §11 R1 (scanned PDF).
`packages/catalog/src/schema.ts` (the Zod output contracts); F1's `extractions` table (`packages/db/src/schema.ts`);
`packages/ai/src/provider.ts` (OpenRouter client to reuse); `knowledge/FWD_OFERTA_ARTISTI_[09-2024].txt`
and `knowledge/Toci_personalizate_CNMB_2025.txt` (golden + scanned fixtures).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the PDF Extraction Pipeline lane (A1) for the Apogee monorepo. You depend on F1 (the
extractions staging table + catalog tables). Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (your source of truth — §4 A1,
§5 step 1, §6 error handling, §8 testing, §11 R1 scanned PDF), docs/workspaces/00-MASTER-PLAN.md,
docs/workspaces/F1-db-backed-catalog.md (the extractions table + loadCatalog interface you stage
toward), then packages/catalog/src/schema.ts (the Zod schemas that are your output contract),
packages/db/src/schema.ts (the extractions table), packages/ai/src/provider.ts (the OpenRouter
client to reuse), and the source docs knowledge/FWD_OFERTA_ARTISTI_[09-2024].txt and
knowledge/Toci_personalizate_CNMB_2025.txt.

Restate your scope in one paragraph before doing anything.

Your job: upload a vendor PDF -> a MULTIMODAL LLM (OpenRouter, Claude vision) extracts structured
rows validated against the existing catalog Zod schemas -> write to the extractions staging table
(status=pending). NOTE: one of the 5 source PDFs, "Toci personalizate", is a SCANNED image with no
text layer, so plain text parsing is INSUFFICIENT — you must send page images to a vision model.

Deliverables:
(1) An extract route/action at apps/web/src/app/api/admin/extract/** that accepts a PDF + a `kind`
(package | artist | venue | photo_location | item), kind auto-detected or admin-selected. The
extraction lib is extractOffer(file) -> { kind, rows } (put it in packages/ai/src/extract.ts).

(2) The multimodal LLM call: send the PDF (page images for the scanned path) via OpenRouter to a
vision-capable model, with the TARGET Zod schema from packages/catalog/src/schema.ts (packageSchema/
artistSchema/banquetVenueSchema/photoLocationSchema/catalogItemSchema, matched to the kind) as the
structured-output contract.

(3) Validate + stage: parse the LLM output against the Zod schema; write to the extractions table
(sourceName, kind, rawJson, status='pending'). NEVER auto-publish — staging only; preserve the raw
LLM output in rawJson for admin correction.

(4) Golden test: the FWD artist roster text extracts to known rows — assert at least INNA = 22000
EUR and Antonia = 7500 EUR (stored as feeEurCents = EUR*100 per artistSchema). PLUS a scanned-PDF
path that returns rows (the Toci source). MOCK the LLM with deterministic fixture output so the test
runs offline; assert the validate-and-stage pipeline, not live model quality.

(5) Low-confidence -> flagged for review: when the model signals low confidence or validation is
partial, stage the row(s) but mark them for review so A2 surfaces them. Never silently drop or
auto-trust a shaky price.

Rules:
- You STAGE to extractions; A2 reviews and publishes. Do NOT publish, and do NOT mutate the live
  catalog tables.
- Do NOT edit F1's packages/db/src/schema.ts or migrations (you WRITE rows to the table F1 created).
- Do NOT edit packages/catalog/src/schema.ts (IMPORT those Zod schemas as your output contract).
- Do NOT edit packages/core (no pricing — you extract DATA). Do NOT touch the admin UI/agent (A2) or
  the director concierge/chat route (B1).
- packages/contracts is FROZEN — do not edit it.
- Money is integer bani and packages/core is the ONLY place a TOTAL is computed; artist fees are
  euro-cents (feeEurCents), not bani — you extract them, you do not price.
- The app already exists — do NOT scaffold. Import only @venue/contracts + your lane + declared deps
  (@venue/catalog schemas, @venue/db, OpenRouter/AI SDK, a PDF->image step).

Workflow: (1) restate scope in one paragraph; (2) write your plan to docs/superpowers/specs/a1-plan.md;
(3) run /autoplan docs/superpowers/specs/a1-plan.md and apply approved decisions; (4) build TDD —
write the golden artist-roster + scanned-path test (mocked LLM) FIRST, then implement until green;
(5) verify: pnpm verify green — show the output; (6) run /ship to open a PR to main (do NOT
auto-merge), noting for A2 the extractions rows it will review and publish.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm F1's `extractions` columns and the catalog Zod schemas you target; confirm the AI SDK multimodal/structured-output API on the installed version.
2. **Plan** — `docs/superpowers/specs/a1-plan.md` (route shape, `kind` detection, multimodal call, scanned-vs-text path, validate+stage, test fixtures).
3. **Review** — `/autoplan docs/superpowers/specs/a1-plan.md`; apply approved decisions.
4. **TDD** — write the golden artist-roster test (INNA 22000 / Antonia 7500) + a scanned-path test with a mocked LLM first; implement to green.
5. **Verify** — `pnpm verify` green; rows land in `extractions` as pending; show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge). Note the staged `extractions` rows A2 consumes.
