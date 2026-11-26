import assert from "node:assert/strict";
import test from "node:test";
import { verifyCertificate } from "./pq-verify.mjs";

const TX = "A".repeat(64);
const HASH = "0x" + "b".repeat(64);
const SIGNER = "qor1x2q6lgf9mlnxs03p6tmhgn2euge30whgfuusj8";

function fixture() {
  return {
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
      txhash: TX,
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
}

test("accepts a matching network attestation", () => {
  assert.equal(verifyCertificate(fixture(), TX, HASH).verified, true);
});

const mutations = [
  ["altered memo", r => r.tx.body.memo += "x"],
  ["wrong transaction", r => r.tx_response.txhash = "C".repeat(64)],
  ["failed transaction", r => r.tx_response.code = 1],
  ["missing PQ signature", r => r.tx.body.extension_options = []],
  ["wrong PQ algorithm", r => r.tx.body.extension_options[0].algorithm_id = 2],
  ["invalid PQ length", r => r.tx.body.extension_options[0].pqc_signature = "AAAA"],
  ["invalid classical length", r => r.tx.signatures = ["AAAA"]],
  ["missing hybrid event", r => r.tx_response.events = []],
  ["failed hybrid verification", r => r.tx_response.events[0].attributes[0].value = "failed"],
  ["wrong verified algorithm", r => r.tx_response.events[0].attributes[1].value = "other"],
  ["unauthorized signer", r => r.tx_response.events[0].attributes[2].value = "unknown"]
];

for (const [name, mutate] of mutations) {
  test("rejects " + name, () => {
    const response = fixture();
    mutate(response);
    assert.throws(() => verifyCertificate(response, TX, HASH));
  });
}