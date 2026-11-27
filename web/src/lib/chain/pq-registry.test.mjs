import assert from "node:assert/strict";
import test from "node:test";
import { getPQCertificate } from "./pq-registry.ts";

test("finds the registered CAB certificate", () => {
  const cert = getPQCertificate("UVhHefLvVrmOtIp5b0r9NQ");
  assert.equal(cert?.certificateHash,
    "0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9");
});

test("returns null for an uncertified case", () => {
  assert.equal(getPQCertificate("unknown-case"), null);
});
