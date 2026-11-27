import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { id } from "ethers";
import { register, prepare } from "./pq-workflow.mjs";

const caseId = "test-case";
const eth = "0x" + "a".repeat(64);
const qor = "B".repeat(64);
const hash = "0x" + "c".repeat(64);
const verified = async () => ({ verified: true });

test("prepare rejects invalid input before network access", async () => {
  await assert.rejects(prepare(caseId, "invalid", async () => {
    assert.fail("Unexpected network access");
  }), /Invalid/);
});

test("registration verifies, preserves existing entries and is idempotent", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cab-pq-"));
  const path = join(dir, "registry.json");
  try {
    writeFileSync(path, JSON.stringify({ existing: { preserved: true } }));
    const first = await register(caseId, eth, qor, hash, path, verified);
    assert.equal(first.unchanged, false);
    const data = JSON.parse(readFileSync(path, "utf8"));
    assert.deepEqual(data.existing, { preserved: true });
    assert.equal(data[id(caseId)].certificateHash, hash);
    const second = await register(caseId, eth, qor, hash, path, verified);
    assert.equal(second.unchanged, true);
    await assert.rejects(
      register(caseId, eth, "D".repeat(64), hash, path, verified),
      /overwrite/
    );
    assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), data);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("failed verification does not modify registry", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cab-pq-"));
  const path = join(dir, "registry.json");
  try {
    writeFileSync(path, "{}");
    await assert.rejects(
      register(caseId, eth, qor, hash, path, async () => ({ verified: false })),
      /not verified/
    );
    assert.equal(readFileSync(path, "utf8"), "{}");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("prepare reproduces the reference certificate", async () => {
  const caseId = "UVhHefLvVrmOtIp5b0r9NQ";
  const transactionHash = "0x2321ff80b2983c316bb94dac8a17f184941d72d6a5dd7b008602b8d46433d818";
  const blockHash = "0x2c283a97eb9c6b1dc92696a958f3e318caefe09d323bdcba66d950f5daef23e2";
  const receipt = {
    status: "0x1",
    transactionHash,
    blockHash,
    blockNumber: "0xb24c7b",
    logs: [{
      address: "0x0a481eeb5971ab086e3b7a2c22fe9c37f91fed6c",
      topics: [
        id("CaseOpened(bytes32,bytes32,uint256)"),
        id(caseId)
      ],
      data: "0xf551498dfcf8e5d24345ae88bdb4380d7f32eea798c625a5ad730a29dbfb7b22" +
        "6aa487d8".padStart(64, "0"),
      transactionHash,
      blockHash,
      blockNumber: "0xb24c7b",
      logIndex: "0x87",
      removed: false
    }]
  };
  const result = await prepare(caseId, transactionHash, async tx => {
    assert.equal(tx, transactionHash);
    return receipt;
  });
  const expected = "0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9";
  assert.equal(result.hash, expected);
  assert.equal(result.memo, `CAB:CaseOpened:v1:${expected}`);
});
