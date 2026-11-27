import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchQorechainCertificate,
  QorechainVerificationUnavailable
} from "./pq-qorechain-rpc.mjs";

const TX = "D2E82762A0802ACC017A0F6C6D6596024A0B7BECED3C245998CEB6D9B77992D5";

function fixture() {
  return {
    tx: { body: { memo: "CAB:CaseOpened:v1:test" } },
    tx_response: { txhash: TX, code: 0 }
  };
}

test("retrieves certificate using uppercase transaction hash", async () => {
  const data = fixture();
  const fetcher = async (url, options) => {
    assert.equal(url,
      "https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/" + TX);
    assert.equal(options.method, "GET");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    return { ok: true, json: async () => data };
  };
  assert.deepEqual(
    await fetchQorechainCertificate(TX.toLowerCase(), fetcher), data
  );
});

test("rejects invalid hashes without network access", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; };
  for (const hash of ["", "../", "0x" + TX, null, 123]) {
    await assert.rejects(
      fetchQorechainCertificate(hash, fetcher),
      /Invalid QoreChain transaction hash/
    );
  }
  assert.equal(calls, 0);
});

const failures = [
  ["HTTP failure", async () => ({ ok: false, status: 503 }),
    /HTTP status 503/],
  ["network failure", async () => { throw new Error("Network failure"); },
    /Network failure/],
  ["invalid JSON", async () => ({
    ok: true, json: async () => { throw new Error("Invalid JSON"); }
  }), /Invalid JSON/],
  ["missing body", async () => ({
    ok: true, json: async () => ({ ...fixture(), tx: {} })
  }), /Missing transaction data/],
  ["missing receipt", async () => ({
    ok: true, json: async () => ({ ...fixture(), tx_response: null })
  }), /Missing transaction data/],
  ["wrong transaction", async () => ({
    ok: true, json: async () => ({
      ...fixture(), tx_response: { txhash: "A".repeat(64) }
    })
  }), /Transaction hash mismatch/]
];

for (const [name, fetcher, message] of failures) {
  test("reports " + name, async () => {
    await assert.rejects(
      fetchQorechainCertificate(TX, fetcher),
      error => {
        assert.ok(error instanceof QorechainVerificationUnavailable);
        assert.equal(error.code, "QORECHAIN_UNAVAILABLE");
        assert.match(error.message, message);
        return true;
      }
    );
  });
}
