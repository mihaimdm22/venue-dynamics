# W10 — Company / Vendor Admin & CRM

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained) — but a read-only admin already ships and is enough for the feasibility story. No CRUD, no leads, no bookings, no PDF upload, no self-serve. Full CRM deferred.
> **Already built:** `apps/web/src/app/(admin)/admin/page.tsx` renders a live READ-ONLY catalog table off `@venue/catalog`; the route group is password-gated via `apps/web/src/middleware.ts` (`APP_PASSWORD` + `app_auth` cookie → 401).
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 2 (parallel).** · **Depends on:** W01 (Vendor/Project/Lead types + schema), W02 (app shell + design system) · **Blocks:** nothing.
> Makes the "edit one catalog file → deploy Monday" feasibility story real: Star Global self-serves, uploads offer PDFs, manages leads and projects.

## README

**Context.** The screenshot describes "Admin Companie: Generează oferte, CRM, urcă pdf-urile cu
oferte, creează proiecte." Star Global (and future vendors) need a self-serve surface: upload
offer PDFs → parsed into catalog drafts for human review → publish; a CRM for leads and
graduation classes (the B2B sales motion); project creation (assembling a class's end-to-end
event); and a catalog editor so the demo's "edit one catalog file → deploy Monday" feasibility
story is visible and real. This is the admin experience that moves the Feasibility and Problem &
Impact rubric criteria, not the concierge.

**Goal.** A working company/vendor admin: PDF-offer upload triggering W09's ingest path and
surfacing parsed drafts; a CRM listing leads and classes with status, contact, headcount, and
ceremony date; project creation; and a catalog editor surface — all behind a minimal auth gate
that defers to W19's middleware.

**Scope (you own these, exclusively):**

- `apps/web/src/app/(admin)/**` — all admin pages beyond any existing stub (dashboard, CRM,
  projects, catalog editor, upload flow); except `apps/web/src/app/(admin)/admin/bookings/**`
  which belongs to W11
- `apps/web/src/components/admin/**` — all admin-specific components
- Migrations in band **`0025-0029`** if additional CRM/project columns are needed beyond W01's base tables

**Out of scope / do NOT touch:** the app shell and navbar (`apps/web/src/app/layout.tsx` and
`components/{nav,shell}/**` — W02 owns those), `packages/contracts` and `packages/db/src/schema.ts`
(W01 — `Vendor`/`Project`/`Lead` types come from there; propose additions via
`.context/contract-changes.md`), the booking-management UI (`apps/web/src/app/(admin)/admin/bookings/**`
— W11 owns it), the PDF-to-embedding pipeline internals (`apps/scraper/src/**` — W09 owns it;
you call a documented API endpoint or server action that triggers it), `apps/web/src/middleware.ts`
(W19 owns it; coordinate the admin-route matcher by proposing in `.context/contract-changes.md`).

**Deliverables.**

1. **Admin dashboard** — overview page: counts/status for active leads, classes, open projects,
   recent bookings (data from Neon via `db()`).
2. **PDF-offer upload flow** — file upload UI that POSTs to an API route triggering the W09
   ingest/parse path; displays returned parsed catalog **drafts** (name, price, description) in a
   review table; publish action writes to the catalog; reject discards the draft.
3. **CRM** — paginated list + detail view for leads and classes: status (new / in-progress /
   booked / closed), contact name/email, headcount, education level, ceremony date, assigned
   persona; inline status transitions.
4. **Project creation** — a project = a class's event assembled end-to-end; create-project form
   (class, venue, tier, entertainments, date); project detail page showing line items from the
   class plan.
5. **Catalog editor** — list catalog entries (from `packages/catalog` seed + any published
   drafts); edit name, description, price (in bani), and availability for each; save persists to
   the DB override table (the "edit one catalog file" feasibility moment).
6. **Forms + UX** — all forms via `react-hook-form` + Zod, optimistic updates, toast feedback;
   tables with sorting and pagination; a minimal admin auth gate (`/admin` protected by a
   session check that defers to W19's middleware once it lands — use a simple env-gated bypass
   stub for now).

**Definition of done.** An admin user can: upload a PDF → see parsed drafts → publish one;
browse and update CRM leads; create a project; edit a catalog entry and save. `pnpm verify`
green; PR open.

**Rubric tie-in.** Feasibility 10% (the "edit one catalog file → deploy Monday" moment) +
Problem & Impact 20% (the B2B admin loop that makes Star Global the customer).

**Key references.** The screenshot (Admin Companie / CRM / upload PDFs / create projects);
10x plan §"Admin offer editor" (ceiling), §"Company / Vendor Admin" surface, and the "edit one
catalog file" feasibility note in
`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`;
`brand/` for Apogee design tokens/colours; W01 schema for `vendors`, `leads`, `projects`
tables; W09's `ingest` API contract (coordinate via `.context/contract-changes.md` if the
trigger endpoint isn't documented yet); current `apps/web/src/app/(admin)/admin/page.tsx`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Company / Vendor Admin & CRM lane (W10) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W10-company-vendor-admin-crm.md,
the current apps/web/src/app/(admin)/admin/page.tsx (and any other existing admin files), and
@venue/contracts for the Vendor, Project, Lead, and Booking types. Also read the 10x plan
sections "Company / Vendor Admin", "Admin offer editor", and the "edit one catalog file"
feasibility note in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Check brand/ for Apogee design tokens (Ink #0B1020, Violet #5B4BE6, Gold #FFC15E).

Your job: build the company/vendor admin surface in apps/web/src/app/(admin)/** and
apps/web/src/components/admin/** — dashboard overview, PDF-offer upload (triggers W09's ingest
path), parsed-draft review + publish flow, a CRM for leads and classes, project creation, and a
catalog editor that lets Star Global edit entries and save. This is the feasibility story:
"edit one catalog file → deploy Monday."

Anti-merge-hell rules:
- packages/contracts is FROZEN — if you need a type change, append it to .context/contract-changes.md
  and code against the proposed type locally until it lands.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init).
- Do not edit apps/web/src/app/layout.tsx or components/{nav,shell}/** (W02 owns the shell).
- Do not edit apps/web/src/app/(admin)/admin/bookings/** (W11 owns the booking UI).
- Do not edit apps/scraper/src/** (W09 owns the ingest internals — call its documented API or
  server action; if that contract isn't documented yet, stub an API route and propose the shape
  in .context/contract-changes.md).
- Do not edit apps/web/src/middleware.ts (W19 owns it — propose the /admin matcher entry in
  .context/contract-changes.md; use an env-gated bypass stub for now).
- Money is integer bani; packages/core is the ONLY place prices compute — render from
  BookingSummary, never re-derive prices in the UI.
- New DB migrations go in your allotted band: 0025-0029.

Workflow: (1) orient — restate your scope and owned dirs in one paragraph; (2) write an
implementation plan to docs/superpowers/specs/w10-plan.md; (3) run /autoplan
docs/superpowers/specs/w10-plan.md and apply the approved decisions; (4) build — forms via
react-hook-form + Zod, optimistic updates, toasts, tables; keep pnpm verify green; (5) verify —
manually exercise the upload → draft → publish flow and the CRM + catalog editor; pnpm verify
green; (6) run /ship to open a PR to main, calling out any .context/contract-changes.md proposals
and the demo moment (edit a catalog entry → save).
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs (`apps/web/src/app/(admin)/**` excl. bookings, `components/admin/**`, migrations `0025-0029`).
2. **Plan** — `docs/superpowers/specs/w10-plan.md` (page routes, component tree, upload/draft flow, CRM data model, catalog editor).
3. **Review** — `/autoplan docs/superpowers/specs/w10-plan.md`; apply approved decisions.
4. **Build** — forms + tables + server actions; keep `pnpm verify` green; stub the admin auth gate, propose middleware matcher in `.context/contract-changes.md`.
5. **Verify** — exercise upload → draft → publish; CRM status transitions; catalog entry edit + save; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`, highlighting the "edit one catalog file" demo moment and any `.context/contract-changes.md` proposals.
