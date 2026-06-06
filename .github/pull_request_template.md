## What & why

<!-- One paragraph: what this changes and the motivation. -->

## Checklist

- [ ] `pnpm verify` passes (typecheck + lint + **enforced ≥90% coverage**)
- [ ] `pnpm build` succeeds and `pnpm e2e` passes (or N/A)
- [ ] Real behavioral tests added/updated for the change (see `TESTING.md`)
- [ ] No change to `packages/contracts` (FROZEN) — or proposed in `.context/contract-changes.md`
- [ ] Import boundaries respected (`ui↛db`, `ai↛apps`, `core↛*`)
- [ ] Money stays integer **bani**, computed only in `packages/core`
- [ ] `CHANGELOG.md` updated for user-facing changes

## Notes

<!-- Tradeoffs, follow-ups, screenshots. -->
