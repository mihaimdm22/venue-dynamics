# Apogee MVP — Copy-Paste Workspace Prompts (Lanes A · B · C · D)

Create four workspaces. Paste one prompt per workspace. **Run Lane A first** (~15 min) so B/C/D
have the real store interface, then fan out B/C/D in parallel. Merge order: A → B → C → D, running
`pnpm verify` between each.

Each prompt tells Claude to use multiple subagents (Explore → parallel implement/test → review).

---

## Lane A — Persistence + Confirm action (LAND FIRST)

```
You are Lane A of the Apogee hackathon MVP, working in your own workspace. We must finish today.

First, read CLAUDE.md, ARCHITECTURE.md, and docs/SIMPLIFIED-MVP-PLAN.md (especially §5 the shared
contract). Money is integer bani; packages/core is the ONLY place prices compute; never recompute
money — pass the BookingSummary through. Touch ONLY your lane's files. Keep `pnpm verify` green.

Use multiple agents to go fast:
- Spawn an Explore agent to read the current apps/web/src/lib/store.ts, its test, and how
  @venue/contracts defines BookingSummary. Report the exact types back.
- Then spawn parallel agents: one implements the code, one writes the tests. Review and reconcile.

Your goal: persist confirmed bookings and expose a confirm Server Action.
1. Extend apps/web/src/lib/store.ts with an in-memory bookings Map implementing EXACTLY the
   BookingRecord interface + saveBooking / getBooking / listBookings from §5 of the plan.
   saveBooking mints a ref "SGA-" + 4 base32 chars (uppercase, no ambiguous 0/O/1/I/L), stores the
   BookingSummary snapshot verbatim, returns the record. listBookings returns newest first.
2. Create apps/web/src/app/(class)/concierge/actions.ts with a "use server" confirmPlan(summary,
   locale) that calls saveBooking and returns { id }. Validate the summary (Zod shape from contracts
   if present, else a minimal guard: has total + lines).
3. Test apps/web/src/lib/store.test.ts: ref format, get round-trip, list ordering.

Do NOT touch the order page, admin page, concierge-client, or packages/ai. When done: run
`pnpm verify`, confirm green, commit with a Conventional Commit (feat:), and report the final
BookingRecord/confirmPlan signatures so the other lanes can rely on them.
```

---

## Lane B — Order share page + QR

```
You are Lane B of the Apogee hackathon MVP, working in your own workspace. We must finish today.

First, read CLAUDE.md, ARCHITECTURE.md, and docs/SIMPLIFIED-MVP-PLAN.md (especially §5 the shared
contract). Money is integer bani; never recompute money — render only from the stored
BookingSummary. Touch ONLY apps/web/src/app/order/** and the apps/web package.json (to add the QR
dep). Keep `pnpm verify` green.

Use multiple agents to go fast:
- Spawn an Explore agent to read the current order/[id]/page.tsx stub, the §5 store interface, and
  how @venue/ui ClassPlanSummary expects its props. Report back.
- Then spawn parallel agents: one builds the page, one wires the QR + writes the test. Reconcile.

Your goal: turn apps/web/src/app/order/[id]/page.tsx (a stub today) into the real shareable plan.
1. Server component: await params, getBooking(id) from apps/web/src/lib/store.ts. If missing,
   call notFound().
2. Render the persisted snapshot with ClassPlanSummary from @venue/ui (locale from the record).
3. Add the `qrcode` npm package to apps/web. Generate, server-side, a QR data URL for the page's own
   absolute URL and render it as <img alt="Scan to open this class plan">.
4. Add a "Confirmed" header with the booking ref and a copy-link affordance.
5. Test apps/web/src/app/order/[id]/page.test.tsx: known id renders total + ref; unknown id 404s.

Code against the §5 store interface (Lane A owns store.ts — do not edit it; if it isn't merged yet,
code to the documented signatures and rebase). When done: `pnpm verify` green, commit (feat:).
```

---

## Lane C — Admin bookings + stage reliability

```
You are Lane C of the Apogee hackathon MVP, working in your own workspace. We must finish today.

First, read CLAUDE.md, ARCHITECTURE.md, and docs/SIMPLIFIED-MVP-PLAN.md (especially §5 the shared
contract). Money is integer bani; render money only from BookingSummary. Touch ONLY
apps/web/src/app/(admin)/**, the app-level files apps/web/src/app/{error,not-found,loading}.tsx,
and apps/web/src/app/api/health/**. Keep `pnpm verify` green.

Use multiple agents to go fast:
- Spawn an Explore agent to read the current (admin)/admin/page.tsx, its test, the §5 store
  interface, and any existing APP_PASSWORD gate. Report back.
- Then spawn parallel agents: one rewrites the admin table, one adds the reliability files + health
  route + tests. Reconcile.

Your goals:
1. Rewrite apps/web/src/app/(admin)/admin/page.tsx to list listBookings() from
   apps/web/src/lib/store.ts: ref, created time, class size, total RON, status — newest first, each
   row links to /order/[id]. Empty state: "No bookings yet." Keep the existing APP_PASSWORD gate.
2. Add apps/web/src/app/error.tsx, not-found.tsx, loading.tsx — small, branded, friendly copy, so a
   runtime error or bad route never white-screens the live demo.
3. Add apps/web/src/app/api/health/route.ts → returns 200 { ok: true } (only ping the DB if
   DATABASE_URL is set; otherwise just ok).
4. Update apps/web/src/app/(admin)/admin/page.test.tsx for the bookings table + empty state.

Code against the §5 store interface (Lane A owns store.ts — do not edit it). When done:
`pnpm verify` green, commit (feat:).
```

---

## Lane D — Confirm CTA + live/offline resilience + demo prep (your "Z")

```
You are Lane D of the Apogee hackathon MVP, working in your own workspace. We must finish today.

First, read CLAUDE.md, ARCHITECTURE.md, and docs/SIMPLIFIED-MVP-PLAN.md (especially §5 the shared
contract). Money is integer bani; never recompute money in the UI or the agent. Touch ONLY
apps/web/src/components/concierge-client.tsx, packages/ai/src/concierge.ts, and docs/DEMO-SCRIPT.md.
Keep `pnpm verify` green.

Use multiple agents to go fast:
- Spawn an Explore agent to read concierge-client.tsx, packages/ai/src/concierge.ts (note the
  existing offlineConciergeTurn fallback), and the §5 confirmPlan action signature. Report back.
- Then spawn parallel agents: one does the Confirm CTA, one does the resilience change + its test,
  one writes the demo script. Reconcile.

Your goals:
1. In apps/web/src/components/concierge-client.tsx add a "Confirm plan" button that appears when a
   cart summary exists. On click, call the confirmPlan(summary, locale) Server Action from
   apps/web/src/app/(class)/concierge/actions.ts and router.push(`/order/${id}`). Disable while busy.
2. In packages/ai/src/concierge.ts: when a LIVE provider call errors (auth / 5xx / timeout), degrade
   to offlineConciergeTurn for that turn instead of only emitting an error string, so a flaky stage
   network still produces a priced plan. Keep existing tests green; add one for the degrade path.
3. Write docs/DEMO-SCRIPT.md: the exact 90-second click-path; the 2-3 prompts to type (must show a
   BASE/EXPERT/VIP tier and a threshold unlock at 150/200 graduates); the offline-fallback talking
   point; and the env keys needed (OPENROUTER_API_KEY with real budget, or AI_PROVIDER=llmok with a
   funded LLMOK_API_KEY).

Code against the §5 confirmPlan action (Lane A owns it — do not edit actions.ts). When done:
`pnpm verify` green, commit (feat:).
```

```

```
