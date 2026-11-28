import assert from "node:assert/strict";
import test from "node:test";

import { bogotaDayRange } from "../src/lib/marketing/visit-report.ts";

test("usa el día colombiano aunque UTC ya esté en el día siguiente", () => {
  const range = bogotaDayRange(undefined, new Date("2026-11-28T04:59:00Z"));
  assert.equal(range.day, "2026-11-27");
  assert.equal(range.gte.toISOString(), "2026-11-27T05:00:00.000Z");
  assert.equal(range.lt.toISOString(), "2026-11-28T05:00:00.000Z");
});

test("acepta días anteriores y usa hoy para fechas inválidas o futuras", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  assert.equal(bogotaDayRange("2026-02-28", now).day, "2026-02-28");
  for (const value of ["2026-02-30", "2026-11-29", ["2026-01-01", "2026-02-02"]]) {
    assert.equal(bogotaDayRange(value, now).day, "2026-11-28");
  }
});
