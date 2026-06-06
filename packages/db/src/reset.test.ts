import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { assertResettable } from "./reset";

describe("assertResettable (db:reset guard)", () => {
  const saved = { allow: process.env.DB_RESET_ALLOW, env: process.env.NODE_ENV };
  beforeEach(() => {
    delete process.env.DB_RESET_ALLOW;
    delete process.env.NODE_ENV;
  });
  afterEach(() => {
    if (saved.allow === undefined) delete process.env.DB_RESET_ALLOW;
    else process.env.DB_RESET_ALLOW = saved.allow;
    if (saved.env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = saved.env;
  });

  it("refuses without DB_RESET_ALLOW=1 (prevents accidental DROP)", () => {
    expect(() => assertResettable("postgres://u@ep-dev.neon.tech/db")).toThrow(/DB_RESET_ALLOW=1/);
  });

  it("refuses a production target even with the flag set", () => {
    process.env.DB_RESET_ALLOW = "1";
    expect(() => assertResettable("postgres://u@ep-prod.neon.tech/db")).toThrow(/production/);
    process.env.NODE_ENV = "production";
    expect(() => assertResettable("postgres://u@ep-dev.neon.tech/db")).toThrow(/production/);
  });

  it("allows a disposable target with the flag", () => {
    process.env.DB_RESET_ALLOW = "1";
    expect(() => assertResettable("postgres://u@ep-dev.neon.tech/db")).not.toThrow();
  });
});
