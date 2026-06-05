import { defineConfig } from "drizzle-kit";

// Migrations use the DIRECT (unpooled) connection — drizzle-kit needs a real
// session, which the neon-http driver cannot provide.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
