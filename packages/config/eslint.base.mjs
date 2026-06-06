import js from "@eslint/js";
import noSecrets from "eslint-plugin-no-secrets";
import noUnsanitized from "eslint-plugin-no-unsanitized";
import importSort from "eslint-plugin-simple-import-sort";
import security from "eslint-plugin-security";
import unused from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Shared flat ESLint config. Next-specific + boundary rules layer on top in root config. */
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
    },
  },
  // ---- Architecture import boundaries (errors, mirror .context/ownership.md) ----
  {
    // ui is presentational: no DB, no AI, and no pricing engine/catalog
    // (money math lives in @venue/core only; ui renders from BookingSummary).
    files: ["packages/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@venue/db",
            "@venue/db/*",
            "@venue/ai",
            "@venue/ai/*",
            "@venue/core",
            "@venue/core/*",
            "@venue/catalog",
            "@venue/catalog/*",
            // also block a relative-path bypass into a sibling package's src/
            // (e.g. ../../core/src/engine). `/src/` is required so this never
            // collides with same-named npm packages like the "ai" SDK.
            "**/db/src/**",
            "**/ai/src/**",
            "**/core/src/**",
            "**/catalog/src/**",
          ],
        },
      ],
    },
  },
  {
    // ai may not reach up into the app composition root.
    files: ["packages/ai/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ["@venue/web", "@venue/web/*", "apps/*", "../../apps/*", "**/web/src/**"],
        },
      ],
    },
  },
  {
    // The pure engine + catalog have no upward imports (may use contracts + each other).
    files: ["packages/core/**/*.{ts,tsx}", "packages/catalog/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@venue/db",
            "@venue/db/*",
            "@venue/ai",
            "@venue/ai/*",
            "@venue/ui",
            "@venue/ui/*",
            "@venue/web",
            "@venue/web/*",
            // also block a relative-path bypass into a sibling package's src/
            "**/db/src/**",
            "**/ai/src/**",
            "**/ui/src/**",
            "**/web/src/**",
          ],
        },
      ],
    },
  },
];
