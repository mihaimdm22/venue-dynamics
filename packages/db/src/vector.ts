import { customType } from "drizzle-orm/pg-core";

/** pgvector column. Dimension is frozen by @venue/contracts EMBED_DIM. */
export const vector = (name: string, dim: number) =>
  customType<{ data: number[]; driverData: string }>({
    dataType() {
      return `vector(${dim})`;
    },
    toDriver(value: number[]) {
      if (value.length !== dim || !value.every(Number.isFinite)) {
        throw new Error(`vector(${dim}) expects ${dim} finite numbers, got ${value.length}`);
      }
      return `[${value.join(",")}]`;
    },
    fromDriver(value: string) {
      return value.slice(1, -1).split(",").map(Number);
    },
  })(name);
