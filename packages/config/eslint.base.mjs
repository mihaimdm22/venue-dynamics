import js from "@eslint/js";
import noSecrets from "eslint-plugin-no-secrets";
import noUnsanitized from "eslint-plugin-no-unsanitized";
import importSort from "eslint-plugin-simple-import-sort";
import security from "eslint-plugin-security";
import unused from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Shared flat ESLint config. Next-specific rules layer on top in apps/web. */
export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    plugins: {
      "simple-import-sort": importSort,
      "unused-imports": unused,
      security,
      "no-secrets": noSecrets,
      "no-unsanitized": noUnsanitized,
    },
    rules: {
      "simple-import-sort/imports": "warn",
      "simple-import-sort/exports": "warn",
      "unused-imports/no-unused-imports": "warn",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "no-unsanitized/method": "warn",
      "no-unsanitized/property": "warn",
      "security/detect-eval-with-expression": "error",
      "security/detect-non-literal-require": "warn",
      "security/detect-child-process": "warn",
      "no-secrets/no-secrets": ["warn", { tolerance: 4.5 }],
      "no-restricted-imports": ["warn", { patterns: ["@venue/db", "@venue/ai", "**/apps/*"] }],
    },
  },
];
