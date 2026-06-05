import js from "@eslint/js";
import tseslint from "typescript-eslint";
import importSort from "eslint-plugin-simple-import-sort";
import unused from "eslint-plugin-unused-imports";
import globals from "globals";

/** Shared flat ESLint config. Next-specific rules layer on top in apps/web. */
export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    plugins: { "simple-import-sort": importSort, "unused-imports": unused },
    rules: {
      "simple-import-sort/imports": "warn",
      "simple-import-sort/exports": "warn",
      "unused-imports/no-unused-imports": "warn",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      // Architecture boundary: the pure engine must not reach the DB or app.
      "no-restricted-imports": ["warn", { patterns: ["@venue/db", "@venue/ai", "**/apps/*"] }],
    },
  },
];
