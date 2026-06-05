import { EMBED_DIM } from "@venue/contracts";
import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

import { vector } from "./vector";

export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  school: text("school").notNull(),
  level: text("level").notNull(), // gimnaziu | liceu | facultate
  classSize: integer("class_size").notNull(),
  ceremonyDate: text("ceremony_date"),
  locale: text("locale").notNull().default("ro"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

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

export const bookingLines = pgTable("booking_lines", {
  id: serial("id").primaryKey(),
  bookingId: text("booking_id")
    .references(() => bookings.id)
    .notNull(),
  sku: text("sku").notNull(),
  qty: integer("qty").notNull().default(1),
  lineTotalBani: integer("line_total_bani").notNull().default(0),
});

export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(), // venue | artist | photo_location
  name: text("name").notNull(),
  data: jsonb("data"),
  source: text("source"),
});

export const ragChunks = pgTable("rag_chunks", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  source: text("source"),
  metadata: jsonb("metadata"),
  embedding: vector("embedding", EMBED_DIM),
});
