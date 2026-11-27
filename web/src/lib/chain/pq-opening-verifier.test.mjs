import test from "node:test";
import assert from "node:assert/strict";
import { id, Interface } from "ethers";
import { verifyPQOpening } from "./pq-opening-verifier.mjs";
import { EthereumVerificationUnavailable } from "./pq-ethereum-rpc.mjs";
import { QorechainVerificationUnavailable } from "./pq-qorechain-rpc.mjs";
import { REGISTRY } from "../../../scripts/pq-certificate.mjs";

const CASE = "UVhHefLvVrmOtIp5b0r9NQ";
const TX = "0x2321ff80b2983c316bb94dac8a17f184941d72d6a5dd7b008602b8d46433d818";
const STATE = "0xf551498dfcf8e5d24345ae88bdb4380d7f32eea798c625a5ad730a29dbfb7b22";
const HASH = "0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9";
const BLOCK = "0x2c283a97eb9c6b1dc92696a958f3e318caefe09d323bdcba66d950f5daef23e2";
const QTX = "D2E82762A0802ACC017A0F6C6D6596024A0B7BECED3C245998CEB6D9B77992D5";
const SIGNER = "qor1x2q6lgf9mlnxs03p6tmhgn2euge30whgfuusj8";

const abi = new Interface([
  "event CaseOpened(bytes32 indexed caseId, bytes32 stateHash, uint256 timestamp)"
]);

function fixture() {
  const event = abi.encodeEventLog(
    abi.getEvent("CaseOpened"), [id(CASE), STATE, 0x6aa487d8]
  );

  const receipt = {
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

  const response = {
    tx: {
      body: {
        memo: "CAB:CaseOpened:v1:" + HASH,
        extension_options: [{
          "@type": "/qorechain.pqc.v1.PQCHybridSignature",
          algorithm_id: 1,
          pqc_signature: Buffer.alloc(4627).toString("base64")
        }]
      },
      signatures: [Buffer.alloc(64).toString("base64")]
    },
    tx_response: {
      code: 0,
      txhash: QTX,
      height: "10776172",
      events: [{
        type: "pqc_hybrid_verify",
        attributes: [
          { key: "status", value: "verified" },
          { key: "algorithm_id", value: "dilithium5" },
          { key: "address", value: SIGNER }
        ]
      }]
    }
  };

  const reference = {
    ethereumTx: TX,
    qorechainTx: QTX,
    certificateHash: HASH
  };

  const dependencies = {
    fetchReceipt: async () => receipt,
    fetchCertificate: async () => response,
    diagnostic: () => {}
  };

  return { receipt, response, reference, dependencies };
}

test("verifies the reference opening across both chains", async () => {
  const f = fixture();
  const result = await verifyPQOpening(CASE, f.reference, f.dependencies);
  assert.equal(result.verified, true);
  assert.equal(result.certificate.hash, HASH);
  assert.equal(result.attestation.transaction, QTX);
  assert.deepEqual(result.warnings, []);
});

test("preserves RPC recovery warnings", async () => {
  const f = fixture();
  const warnings = [];
  f.dependencies.diagnostic = m => warnings.push(m);
  f.dependencies.fetchReceipt = async (tx, fetcher, diagnostic) => {
    diagnostic("Primary RPC failed");
    diagnostic("Alternative RPC recovered");
    return f.receipt;
  };
  const result = await verifyPQOpening(CASE, f.reference, f.dependencies);
  assert.equal(result.verified, true);
  assert.equal(result.warnings.length, 2);
  assert.deepEqual(result.warnings, warnings);
});

test("rejects opening for a different case", async () => {
  const f = fixture();
  await assert.rejects(
    verifyPQOpening("wrong-case", f.reference, f.dependencies),
    { code: "PQ_VERIFICATION_FAILED", stage: "Ethereum" }
  );
});

test("rejects mismatched certificate hash before querying QoreChain", async () => {
  const f = fixture();
  let calls = 0;
  f.reference.certificateHash = "0x" + "00".repeat(32);
  f.dependencies.fetchCertificate = async () => { calls++; };
  await assert.rejects(
    verifyPQOpening(CASE, f.reference, f.dependencies),
    { code: "PQ_VERIFICATION_FAILED", stage: "Ethereum" }
  );
  assert.equal(calls, 0);
});

test("rejects mismatched QoreChain memo", async () => {
  const f = fixture();
  f.response.tx.body.memo = "wrong";
  await assert.rejects(
    verifyPQOpening(CASE, f.reference, f.dependencies),
    { code: "PQ_VERIFICATION_FAILED", stage: "QoreChain" }
  );
});

test("rejects missing hybrid verification event", async () => {
  const f = fixture();
  f.response.tx_response.events = [];
  await assert.rejects(
    verifyPQOpening(CASE, f.reference, f.dependencies),
    { code: "PQ_VERIFICATION_FAILED", stage: "QoreChain" }
  );
});

test("preserves Ethereum availability failure", async () => {
  const f = fixture();
  f.dependencies.fetchReceipt = async () => {
    throw new EthereumVerificationUnavailable("Both providers failed");
  };
  await assert.rejects(
    verifyPQOpening(CASE, f.reference, f.dependencies),
    { code: "ETHEREUM_UNAVAILABLE" }
  );
});

test("preserves QoreChain availability failure", async () => {
  const f = fixture();
  f.dependencies.fetchCertificate = async () => {
    throw new QorechainVerificationUnavailable("Endpoint unavailable");
  };
  await assert.rejects(
    verifyPQOpening(CASE, f.reference, f.dependencies),
    { code: "QORECHAIN_UNAVAILABLE" }
  );
});
