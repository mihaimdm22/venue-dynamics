/* Seed catalog/vendors into Neon. Run with: pnpm db:seed */
import { CATALOG } from "@venue/catalog";

async function main() {
  console.log(`[seed] ${CATALOG.length} catalog items ready to seed (stub).`);
  // TODO(Lane A/D): insert CATALOG + scraped vendors once DATABASE_URL is set.
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
