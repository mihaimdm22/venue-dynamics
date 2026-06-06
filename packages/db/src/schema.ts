import { EMBED_DIM } from "@venue/contracts";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { vector } from "./vector";

/**
 * One Neon Postgres holds relational + vector data. Money is integer bani
 * (1 RON = 100 bani); user-facing labels carry EN/RO columns. The existing five
 * tables (classes/bookings/booking_lines/vendors/rag_chunks) are byte-identical
 * to migration 0000 so 0001 is purely additive (the hand-authored CREATE EXTENSION
 * vector + HNSW index live in 0000).
 */

// ─────────────────────────── catalog ───────────────────────────

/** Flat, engine-facing catalog mirror of @venue/catalog CATALOG. */
export const items = pgTable("items", {
  sku: text("sku").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameRo: text("name_ro").notNull(),
  priceBani: integer("price_bani").notNull(),
  unit: text("unit").notNull(),
  tierGroup: text("tier_group"),
  minParticipants: integer("min_participants"),
  optIn: boolean("opt_in").notNull().default(false),
  requires: jsonb("requires").$type<string[]>(),
});

/** Ceremony tiers BASE/EXPERT/VIP with highlights. */
export const packages = pgTable("packages", {
  sku: text("sku").primaryKey(),
  tier: text("tier").notNull(),
  priceBani: integer("price_bani").notNull(),
  minParticipants: integer("min_participants").notNull(),
  outdoorAddOnBani: integer("outdoor_add_on_bani").notNull().default(0),
  highlights: jsonb("highlights").$type<string[]>().notNull(),
});

/** Banquet venues — real band + uniform sourced anchor (not a per-venue quote). */
export const venues = pgTable("venues", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  tier: text("tier").notNull(),
  pricePerPersonBani: integer("price_per_person_bani").notNull(),
  bandMinRon: integer("band_min_ron").notNull(),
  bandMaxRon: integer("band_max_ron").notNull(),
});

/** Entertainment roster. fee_eur_cents = EUR x 100 (euro-cents, NOT bani). */
export const artists = pgTable("artists", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  feeEurCents: integer("fee_eur_cents").notNull(),
  category: text("category").notNull(),
  rider: text("rider"),
  feeNote: text("fee_note"),
});

/** Photo-session locations (26 real spots). */
export const photoLocations = pgTable("photo_locations", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  area: text("area"),
  isPublic: boolean("is_public").notNull().default(false),
  schedule: text("schedule"),
  availableFrom: text("available_from"),
  minSpendBani: integer("min_spend_bani"),
  ticketBani: integer("ticket_bani"),
  note: text("note"),
});

/** Inert config: discount/free-unit rules. Mechanics live in the engine (I4). */
export const discountRules = pgTable("discount_rules", {
  code: text("code").primaryKey(),
  kind: text("kind").notNull(),
  value: integer("value").notNull(),
  scope: text("scope").notNull(),
  note: text("note"),
});

/** Inert config: threshold unlock numbers (live band >=150, national artist >=200). */
export const thresholds = pgTable("thresholds", {
  key: text("key").primaryKey(),
  value: integer("value").notNull(),
  note: text("note"),
});

// ─────────────────────────── vendors / ingestion ───────────────────────────

/** EXISTING (migration 0000) — keep byte-identical. */
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(), // venue | artist | photo_location
  name: text("name").notNull(),
  data: jsonb("data"),
  source: text("source"),
});

/** RAG ingestion run bookkeeping (W09/scraper writes these). */
export const ingestionRuns = pgTable("ingestion_runs", {
  id: serial("id").primaryKey(),
  source: text("source").notNull(),
  status: text("status").notNull().default("running"),
  chunks: integer("chunks").notNull().default(0),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
  error: text("error"),
});

// ─────────────────────────── org / bookings ───────────────────────────

/** EXISTING (migration 0000) — keep byte-identical. */
export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  school: text("school").notNull(),
  level: text("level").notNull(), // gimnaziu | liceu | facultate
  classSize: integer("class_size").notNull(),
  ceremonyDate: text("ceremony_date"),
  locale: text("locale").notNull().default("ro"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** EXISTING (migration 0000) — keep byte-identical. `id` is the human booking ref (e.g. SGA-7F3K). */
export const bookings = pgTable("bookings", {
  id: text("id").primaryKey(), // booking ref e.g. SGA-7F3K
  classId: integer("class_id").references(() => classes.id),
  status: text("status").notNull().default("draft"),
  totalBani: integer("total_bani").notNull().default(0),
  locale: text("locale").notNull().default("ro"),
  // full engine BookingSummary snapshot — /order/[id] renders from this truth
  summary: jsonb("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** EXISTING (migration 0000) — keep byte-identical. */
export const bookingLines = pgTable("booking_lines", {
  id: serial("id").primaryKey(),
  bookingId: text("booking_id")
    .references(() => bookings.id)
    .notNull(),
  sku: text("sku").notNull(),
  qty: integer("qty").notNull().default(1),
  lineTotalBani: integer("line_total_bani").notNull().default(0),
});

/** Minimal users/roles. I6 (Security) owns the auth logic; this is just the table. */
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    role: text("role").notNull().default("viewer"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)],
);

// ─────────────────────────── RAG ───────────────────────────

/**
 * The HNSW index is modeled here so `drizzle-kit generate`/`push` stay aware of it
 * (an unmodeled index would be DROPped by `push`). The extension + the original index
 * are created in migration 0000; the generated CREATE INDEX is idempotent (IF NOT EXISTS).
 */
export const ragChunks = pgTable(
  "rag_chunks",
  {
    id: serial("id").primaryKey(),
    content: text("content").notNull(),
    source: text("source"),
    metadata: jsonb("metadata"),
    embedding: vector("embedding", EMBED_DIM),
  },
  (t) => [index("rag_chunks_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops"))],
);
