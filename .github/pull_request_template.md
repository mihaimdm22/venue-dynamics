## What & why

<!-- One paragraph: what this changes and the motivation. -->

## Lane

<!-- e.g. I8 (platform/ops), I1 (database), I4 (engine)… -->

## Checklist

- [ ] `pnpm verify` passes (typecheck + lint + **enforced ≥90% coverage**)
- [ ] `pnpm build` succeeds and `pnpm e2e` passes (or N/A)
- [ ] Real behavioral tests added/updated for the change (see `TESTING.md`)
- [ ] No change to `packages/contracts` (FROZEN) — or proposed in `.context/contract-changes.md`
- [ ] Import boundaries respected (`ui↛db`, `ai↛apps`, `core↛*`)
- [ ] Money stays integer **bani**, computed only in `packages/core`
- [ ] Env changes are additive **names** only — no secrets/values committed
- [ ] `CHANGELOG.md` updated for user-facing changes

## Notes

<!-- Tradeoffs, follow-ups, screenshots. -->
