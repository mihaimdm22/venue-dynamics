// Loads the @testing-library/jest-dom matcher augmentations onto Vitest's Assertion
// type for `tsc` (component tests in this app use toBeInTheDocument, toHaveAttribute, …).
import "@testing-library/jest-dom/vitest";
