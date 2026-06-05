import base from "./packages/config/eslint.base.mjs";

export default [
  {
    ignores: [
      "**/.next/**",
      "**/dist/**",
      "**/.turbo/**",
      "**/node_modules/**",
      "**/next-env.d.ts",
      "packages/db/drizzle/**",
    ],
  },
  ...base,
];
