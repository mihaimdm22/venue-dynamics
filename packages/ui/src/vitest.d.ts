// Loads the @testing-library/jest-dom matcher augmentations (toBeInTheDocument,
// toBeDisabled, …) onto Vitest's Assertion type for `tsc`. Scoped to this package's
// own compilation; not imported by index.ts, so it does not leak to consumers.
import "@testing-library/jest-dom/vitest";
