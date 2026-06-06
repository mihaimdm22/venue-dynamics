CREATE TABLE "artists" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"fee_eur_cents" integer NOT NULL,
	"category" text NOT NULL,
	"rider" text,
	"fee_note" text
);
--> statement-breakpoint
CREATE TABLE "discount_rules" (
	"code" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"value" integer NOT NULL,
	"scope" text NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"chunks" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "items" (
	"sku" text PRIMARY KEY NOT NULL,
	"name_en" text NOT NULL,
	"name_ro" text NOT NULL,
	"price_bani" integer NOT NULL,
	"unit" text NOT NULL,
	"tier_group" text,
	"min_participants" integer,
	"opt_in" boolean DEFAULT false NOT NULL,
	"requires" jsonb
);
--> statement-breakpoint
CREATE TABLE "packages" (
	"sku" text PRIMARY KEY NOT NULL,
	"tier" text NOT NULL,
	"price_bani" integer NOT NULL,
	"min_participants" integer NOT NULL,
	"outdoor_add_on_bani" integer DEFAULT 0 NOT NULL,
	"highlights" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photo_locations" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"area" text,
	"is_public" boolean DEFAULT false NOT NULL,
	"schedule" text,
	"available_from" text,
	"min_spend_bani" integer,
	"ticket_bani" integer,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "thresholds" (
	"key" text PRIMARY KEY NOT NULL,
	"value" integer NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "venues" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"tier" text NOT NULL,
	"price_per_person_bani" integer NOT NULL,
	"band_min_ron" integer NOT NULL,
	"band_max_ron" integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uq" ON "users" USING btree ("email");