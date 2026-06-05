/**
 * Ingestion (off the demo critical path). Reads knowledge/ + curated vendor
 * sources, normalizes vendors/venues/artists/photo-locations into Neon.
 * Live web scraping is deferred to post-hackathon (anti-bot + fragility).
 */
import { CATALOG } from "@venue/catalog";

async function main() {
  console.log(`[ingest] catalog has ${CATALOG.length} items; vendor ingestion = stub.`);
  // TODO(Lane D): parse knowledge/*.txt + curated sources -> vendors table.
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
