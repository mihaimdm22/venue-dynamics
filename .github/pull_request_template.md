## Summary

<!-- What changed and why, in 1–3 sentences. -->

## Lane

<!-- e.g. I8 (platform/ops), I1 (database), I4 (engine)… -->

## Checklist

- [ ] `pnpm verify` is green (typecheck + lint + test)
- [ ] New/changed code has real tests (assertions, not "is defined" filler)
- [ ] No edits to `packages/contracts` (FROZEN — propose in `.context/contract-changes.md`)
- [ ] Imports stay within my lane + `@venue/contracts` + declared deps (see `.context/ownership.md`)
- [ ] Money stays integer **bani**; prices are computed only in `packages/core`
- [ ] Env changes are additive **names** only — no secrets/values committed
