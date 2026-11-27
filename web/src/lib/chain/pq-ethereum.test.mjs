import test from "node:test";
import assert from "node:assert/strict";
import { id, Interface } from "ethers";
import { certificateFromReceipt } from "./pq-ethereum.mjs";
import { REGISTRY } from "../../../scripts/pq-certificate.mjs";

const CASE = "UVhHefLvVrmOtIp5b0r9NQ";
const TX = "0x2321ff80b2983c316bb94dac8a17f184941d72d6a5dd7b008602b8d46433d818";
const STATE = "0xf551498dfcf8e5d24345ae88bdb4380d7f32eea798c625a5ad730a29dbfb7b22";
const HASH = "0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9";
const BLOCK = "0x2c283a97eb9c6b1dc92696a958f3e318caefe09d323bdcba66d950f5daef23e2";

const abi = new Interface([
  "event CaseOpened(bytes32 indexed caseId, bytes32 stateHash, uint256 timestamp)"
]);

function fixture() {
  const event = abi.encodeEventLog(
    abi.getEvent("CaseOpened"), [id(CASE), STATE, 0x6aa487d8]
  );
  return {
    status: "0x1",
    transactionHash: TX,
    blockNumber: "0xb24c7b",
    blockHash: BLOCK,
    logs: [{
      address: REGISTRY,
      topics: event.topics,
      data: event.data,
      transactionHash: TX,
      blockNumber: "0xb24c7b",
      blockHash: BLOCK,
      logIndex: "0x87",
      removed: false
    }]
  };
}

test("reconstructs the reference certificate", () => {
  assert.equal(certificateFromReceipt(CASE, TX, fixture()).hash, HASH);
});

test("rejects missing receipt", () => {
  assert.throws(() => certificateFromReceipt(CASE, TX, null));
});

test("rejects wrong case", () => {
  assert.throws(() => certificateFromReceipt("wrong-case", TX, fixture()));
});

const mutations = [
  ["failed transaction", r => r.status = "0x0"],
  ["wrong transaction", r => r.transactionHash = "0x00"],
  ["wrong contract", r => r.logs[0].address = "0x00"],
  ["wrong event", r => r.logs[0].topics[0] = "0x00"],
  ["removed event", r => r.logs[0].removed = true],
  ["missing event", r => r.logs = []],
  ["duplicate event", r => r.logs.push(r.logs[0])],
  ["wrong log transaction", r => r.logs[0].transactionHash = "0x00"],
  ["wrong block number", r => r.logs[0].blockNumber = "0x1"],
  ["wrong block hash", r => r.logs[0].blockHash = "0x00"]
];

for (const [name, mutate] of mutations) {
  test("rejects " + name, () => {
    const receipt = fixture();
    mutate(receipt);
    assert.throws(() => certificateFromReceipt(CASE, TX, receipt));
  });
}
