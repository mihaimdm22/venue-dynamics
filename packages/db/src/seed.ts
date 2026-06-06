/* Seed the real catalog v2 into Neon. Run with: pnpm db:seed */
import { fileURLToPath } from "node:url";

import { closeDb, txDb } from "./client";
import { seedDatabase } from "./seeder";

export async function runSeed(): Promise<void> {
  await seedDatabase(txDb());
  await closeDb();
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  runSeed()
    .then(() => console.log("[seed] catalog v2 seeded."))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
