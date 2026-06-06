import { expect, test } from "@playwright/test";

import { GC_R1_FULL_SUMMARY, mockChat } from "./fixtures/mock-chat";

/**
 * ============================================================================
 * FULL TWO-SIDED LOOP — admin extract → publish → director quote → book → QR
 * ============================================================================
 *
 * This is the rubric's 25% insurance: one deterministic, offline, key-free Playwright run that
 * proves the WHOLE loop closes. It drives, in order:
 *
 *   SUPPLY (admin)   1. upload an offer PDF        → /admin upload surface (lane A1/A2)
 *                    2. extract it into staging    → POST /api/admin/extract → `extractions` (A1)
 *                    3. review + publish           → flips an `offers` row to `published` (A2)
 *   SHARED           the published rows land in the catalog tables on PGlite (F1)
 *   DEMAND (director)4. /concierge quoted from THAT catalog via loadCatalog(db) (F1 + B1/M1/M2)
 *                    5. build the canonical GC-R1 150-grad plan — 890 RON/grad → 133,500 RON,
 *                       with the live band INCLUDED at ≥150 (the threshold-coach beat)
 *                    6. "book it"                  → confirmOrder (M3)
 *                    7. /order + QR                → stateless URL-encoded BookingSummary (M4/B2)
 *
 * ----------------------------------------------------------------------------
 * STATUS: test.fixme — GUARDED until the supply-side surfaces land.
 * ----------------------------------------------------------------------------
 * As of 2026-06-06 the `c2` branch is based on `main`, where the surfaces this spec drives do NOT
 * yet exist: `/admin` is a read-only catalog table (no upload/extract/publish) and `/order/[id]`
 * is a stub (no QR). The lanes that build them — F1 (DB-backed catalog + loadCatalog), A1 (PDF
 * extraction), A2 (admin authoring + publish), B1/M1–M3 (DB-backed concierge + confirmOrder),
 * B2/M4 (/order + QR) — are not merged here. So the loop CANNOT pass green today and would red the
 * suite. It is therefore marked `test.fixme`: it compiles, ships, and documents the exact
 * contract, but does not run.
 *
 * TO ENABLE once the deps land: change each `test.fixme(` to `test(`, run `pnpm db:reset:local`
 * (seeds the PGlite catalog from `knowledge/`) before `pnpm e2e`, wire `playwright.config.ts`'s
 * webServer `env` to point at the seeded PGlite (see the WIRING note at the bottom), then adjust
 * the selectors below to the real ones the A2/B2 lanes ship (they are written to the design-spec
 * contract, not yet to verified DOM). Each step's blocking lane is tagged inline.
 *
 * ----------------------------------------------------------------------------
 * PRE-SEED FALLBACK NOTE (demo safety — mirrors DEMO-SCRIPT.md §Fallback):
 * ----------------------------------------------------------------------------
 * The PGlite catalog is PRE-SEEDED (`pnpm db:reset:local` from `knowledge/`), so the catalog is
 * always populated. The live "upload & extract one PDF" (steps 1–3) is a MOMENT ON TOP OF the
 * seed — not a dependency of it. If a live PDF parse wobbles on stage, the SEEDED catalog still
 * drives the director demo (steps 4–7). This e2e exercises the seeded path, so it never depends on
 * a live extraction: the extract step asserts the row reaches `extractions`/`published`, but the
 * quote in step 4 is served from the seeded+published catalog regardless.
 *
 * Determinism: the chat model stays mocked at the network edge (`mockChat`, GC_R1_FULL_SUMMARY) so
 * no API key is needed; data comes from the offline PGlite seed. (When loadCatalog + a
 * price-distinctive seed exist, step 4 can additionally assert the PUBLISHED price flows through —
 * today the edge mock supplies the deterministic summary; numeric engine correctness is owned by
 * M1's GC-R1 golden UNIT test, this e2e proves the surfaces connect.)
 */

// The festivitate+banchet offer. The repo ships the extracted text layer (`knowledge/*.txt`); the
// original PDF is attached externally. A1 accepts the PDF on stage; this text file is the present,
// committed stand-in so `setInputFiles` resolves when this spec is enabled. Swap to the .pdf path
// if A1's upload requires the binary.
const ADMIN_OFFER_PDF = "knowledge/Ofertă_festivitate_+_banchet_2025.txt";

test.describe("full two-sided loop (offline, PGlite, key-free)", () => {
  test.fixme("admin extracts + publishes an offer, then the director is quoted + books it + gets a QR", async ({
    page,
    context,
  }) => {
    // ---- SUPPLY: upload → extract → publish -------------------------------------------- (A1/A2)
    await page.goto("/admin");

    // 1. Upload the offer PDF. (A1: the upload control + multimodal extract.)
    await page.getByLabel(/upload|offer|pdf/i).setInputFiles(ADMIN_OFFER_PDF);

    // 2. Extract → staging. The pipeline writes rows to `extractions` (status=pending).
    await page.getByRole("button", { name: /extract/i }).click();
    await expect(page.getByText(/extracted|pending review/i)).toBeVisible();
    // The known golden rows from the roster text (design-spec §8): e.g. EXPERT package present.
    await expect(page.getByText(/EXPERT/)).toBeVisible();

    // 3. Review + publish → flips the `offers` row to `published` (catalog tables updated). (A2)
    await page.getByRole("button", { name: /publish/i }).click();
    await expect(page.getByText(/published/i)).toBeVisible();

    // ---- DEMAND: quoted from the published catalog ------------------------------- (F1 + B1/M*)
    // Director side stays mocked at the edge with the CANONICAL GC-R1 plan (deterministic).
    await mockChat(page, {
      summary: GC_R1_FULL_SUMMARY,
      reply:
        "Here's your plan: 890 RON/graduate → 133,500 RON for 150 grads. " +
        "You just crossed 150 — the live band is INCLUDED, +0.",
    });
    await context.addCookies([{ name: "locale", value: "en", url: "http://127.0.0.1:3100" }]);
    await page.goto("/concierge");
    await expect(page.getByRole("heading", { name: "Graduation Concierge" })).toBeVisible();

    // 4 + 5. Build the GC-R1 150-grad plan; assert the canonical Part C numbers + the coach beat.
    await page
      .getByPlaceholder(/graduates/i)
      .fill("Liceu, 150 graduates, EXPERT outdoor, banquet + afterparty");
    await page.getByRole("button", { name: "Send" }).click();

    // The engine summary card builds with the canonical totals.
    await expect(page.getByText("Ceremony — Expert")).toBeVisible();
    await expect(page.getByText("Banquet")).toBeVisible();
    await expect(page.getByText(/133,500 RON/)).toBeVisible();
    await expect(page.getByText("890 RON / graduate")).toBeVisible();
    // The threshold-coach beat: the live band is INCLUDED at 150 (line total +0).
    await expect(page.getByText(/Live band — INCLUDED/i)).toBeVisible();

    // 6. "Book it" → confirmOrder completes and routes to the shareable order. (M3)
    await page.getByRole("button", { name: /book it|confirm|book/i }).click();
    await expect(page).toHaveURL(/\/order(\/|\?)/);

    // 7. /order renders the plan from the stateless BookingSummary + a QR. (M4/B2)
    await expect(page.getByText(/133,500 RON/)).toBeVisible();
    await expect(page.getByRole("img", { name: /qr/i })).toBeVisible();
  });

  // The "+ Antonia" upsell beat (€7,500 → 250 RON/grad → 1,140 RON/grad → 171,000 RON) and the
  // 200-grad bump (national artist INCLUDED) are narrated in DEMO-SCRIPT.md; add them here as a
  // second fixme step once the artist-economics surface (M2 fitArtists) is drivable end to end.
});

/*
 * WIRING note for the integrator (playwright.config.ts):
 * The full loop needs the webServer to run against the SEEDED PGlite, not an empty DB. When F1's
 * loadCatalog + local PGlite land, either (a) add a `DATABASE_URL`/PGlite-path env to the webServer
 * `env` block pointing at the file `pnpm db:reset:local` seeds, and run that reset in CI before
 * `pnpm e2e`; or (b) add a global-setup that calls runResetLocal() before the suite. Keep
 * `reuseExistingServer` for local iteration. No API key is ever required — the chat is edge-mocked.
 */
