import nextPlugin from "@next/eslint-plugin-next";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";

import base from "./packages/config/eslint.base.mjs";

export default [
  {
    ignores: [
      "**/.next/**",
      "**/dist/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/node_modules/**",
      "**/next-env.d.ts",
      "packages/db/drizzle/**",
      "brand/**",
    ],
  },
  ...base,
  {
    // Architecture boundary: the PURE engine + catalog must not reach DB/AI/UI/apps.
    // (Apps are the composition root and may import anything.)
    files: ["packages/core/**/*.ts", "packages/catalog/**/*.ts"],
    rules: {
      "no-restricted-imports": ["warn", { patterns: ["@venue/db", "@venue/ai", "@venue/ui"] }],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "@next/next": nextPlugin, "react-hooks": reactHooks, "jsx-a11y": jsxA11y },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      "@next/next/no-html-link-for-pages": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "jsx-a11y/alt-text": "warn",
      "jsx-a11y/anchor-is-valid": "warn",
      "jsx-a11y/label-has-associated-control": "warn",
    },
  },
];
