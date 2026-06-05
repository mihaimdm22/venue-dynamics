import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url().optional(),
  DATABASE_URL_UNPOOLED: z.string().url().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().url().optional(),
  APP_PASSWORD: z.string().optional(),
  NEXT_PUBLIC_DEFAULT_LOCALE: z.enum(["en", "ro"]).default("en"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  throw new Error(
    `Invalid environment variables — ${issues}. Check .env.local against .env.example.`,
  );
}
export const env = parsed.data;

/** Call before any DB access; throws a clear message if unset. */
export function assertDb(): string {
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set — copy .env.example to .env.local and add your Neon URL.",
    );
  }
  return env.DATABASE_URL;
}
