import assert from "node:assert/strict";
import test from "node:test";
import { createCertificate } from "./pq-certificate.mjs";

const opening = {
  caseIdHash: "0x9fabb68da9fa8a078e49aad13a4bb93e2551070a4fb298eff110762c322320f1",
  stateHash: "0xf551498dfcf8e5d24345ae88bdb4380d7f32eea798c625a5ad730a29dbfb7b22",
  transactionHash: "0x2321ff80b2983c316bb94dac8a17f184941d72d6a5dd7b008602b8d46433d818",
  blockNumber: 11684987,
  logIndex: 135
};

test("reproduces the reference certificate", () => {
  assert.equal(
    createCertificate(opening).hash,
    "0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9"
  );
});

test("certificate is deterministic", () => {
  assert.deepEqual(
    createCertificate(opening),
    createCertificate(opening)
  );
});

test("changing any event field changes the hash", () => {
  const original = createCertificate(opening).hash;

  for (const field of Object.keys(opening)) {
    const value = typeof opening[field] === "number"
      ? opening[field] + 1
      : "0x" + "00".repeat(32);

    assert.notEqual(
      createCertificate({ ...opening, [field]: value }).hash,
      original,
      field
    );
  }
});