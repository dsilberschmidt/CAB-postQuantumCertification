import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchFinalizedReceipt,
  EthereumVerificationUnavailable
} from "./pq-ethereum-rpc.mjs";

const TX = "0x" + "ab".repeat(32);
const BLOCK = "0x" + "cd".repeat(32);
const OTHER = "0x" + "ef".repeat(32);

function fixture(overrides = {}) {
  const calls = [];
  const warnings = [];
  const receipt = {
    transactionHash: TX,
    blockNumber: "0x100",
    blockHash: BLOCK
  };

  const fetcher = async (url, options) => {
    const provider = url.includes("blockreq") ? "Blockreq" : "PublicNode";
    const request = JSON.parse(options.body);
    const key = provider + ":" + request.method +
      (request.method === "eth_getBlockByNumber" ? ":" + request.params[0] : "");
    calls.push(key);

    assert.equal(options.method, "POST");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");

    const defaults = {
      eth_chainId: "0xaa36a7",
      eth_getTransactionReceipt: receipt,
      eth_getBlockByNumber: request.params[0] === "finalized"
        ? { number: "0x200", hash: OTHER }
        : { number: "0x100", hash: BLOCK }
    };

    const response = overrides[key] ?? { result: defaults[request.method] };
    if (response.networkError)
      throw new Error("Network failure");

    return {
      ok: response.ok !== false,
      json: async () => ({ jsonrpc: "2.0", id: 1, ...response })
    };
  };

  return {
    calls, warnings, receipt,
    run: () => fetchFinalizedReceipt(TX, fetcher, m => warnings.push(m))
  };
}

test("uses complementary providers", async () => {
  const f = fixture();
  assert.deepEqual(await f.run(), f.receipt);
  assert.deepEqual(f.calls, [
    "Blockreq:eth_chainId",
    "Blockreq:eth_getTransactionReceipt",
    "PublicNode:eth_chainId",
    "PublicNode:eth_getBlockByNumber:finalized",
    "PublicNode:eth_getBlockByNumber:0x100"
  ]);
  assert.equal(f.warnings.length, 0);
});

const failures = [
  ["HTTP failure", { ok: false }],
  ["network failure", { networkError: true }],
  ["RPC error", { error: { code: -32601 } }],
  ["wrong response id", { id: 2 }],
  ["wrong RPC version", { jsonrpc: "1.0" }],
  ["missing receipt", { result: null }],
  ["malformed receipt", { result: {} }]
];

for (const [name, response] of failures) {
  test("receipt fallback after " + name, async () => {
    const f = fixture({
      "Blockreq:eth_getTransactionReceipt": response
    });
    assert.deepEqual(await f.run(), f.receipt);
    assert.ok(f.calls.includes("PublicNode:eth_getTransactionReceipt"));
    assert.ok(f.warnings.some(m => m.includes("Blockreq: eth_getTransactionReceipt")));
  });
}

test("rejects wrong chain and uses alternative", async () => {
  const f = fixture({
    "Blockreq:eth_chainId": { result: "0x1" }
  });
  assert.deepEqual(await f.run(), f.receipt);
  assert.ok(f.warnings.some(m => m.includes("Unexpected Ethereum chain")));
  assert.ok(!f.calls.includes("Blockreq:eth_getTransactionReceipt"));
});

test("canonical block fallback", async () => {
  const f = fixture({
    "PublicNode:eth_getBlockByNumber:0x100": { result: null }
  });
  assert.deepEqual(await f.run(), f.receipt);
  assert.ok(f.calls.includes("Blockreq:eth_getBlockByNumber:0x100"));
  assert.ok(f.warnings.length > 0);
});

test("finality fallback", async () => {
  const f = fixture({
    "PublicNode:eth_getBlockByNumber:finalized": {
      result: { number: "0xff", hash: OTHER }
    }
  });
  assert.deepEqual(await f.run(), f.receipt);
  assert.ok(f.calls.includes("Blockreq:eth_getBlockByNumber:finalized"));
  assert.ok(f.warnings.length > 0);
});

test("both receipt providers unavailable", async () => {
  const f = fixture({
    "Blockreq:eth_getTransactionReceipt": { result: null },
    "PublicNode:eth_getTransactionReceipt": { result: null }
  });
  await assert.rejects(f.run(), EthereumVerificationUnavailable);
  assert.equal(f.warnings.length, 2);
});

test("neither provider confirms finality", async () => {
  const f = fixture({
    "Blockreq:eth_getBlockByNumber:finalized": { result: null },
    "PublicNode:eth_getBlockByNumber:finalized": { result: null }
  });
  await assert.rejects(f.run(), EthereumVerificationUnavailable);
  assert.equal(f.warnings.length, 2);
});

test("neither provider supplies canonical block", async () => {
  const f = fixture({
    "Blockreq:eth_getBlockByNumber:0x100": { result: null },
    "PublicNode:eth_getBlockByNumber:0x100": { result: null }
  });
  await assert.rejects(f.run(), EthereumVerificationUnavailable);
  assert.equal(f.warnings.length, 2);
});

test("rejects contradictory canonical hash", async () => {
  const f = fixture({
    "PublicNode:eth_getBlockByNumber:0x100": {
      result: { number: "0x100", hash: OTHER }
    }
  });
  await assert.rejects(f.run(), /canonical block mismatch/);
});

test("rejects contradictory canonical number", async () => {
  const f = fixture({
    "PublicNode:eth_getBlockByNumber:0x100": {
      result: { number: "0x101", hash: BLOCK }
    }
  });
  await assert.rejects(f.run(), /canonical block mismatch/);
});


test("warning includes RPC error code", async () => {
  const f = fixture({
    "Blockreq:eth_getTransactionReceipt": { error: { code: -32601 } }
  });
  await f.run();
  assert.ok(f.warnings.some(m => m.includes("RPC error -32601")));
});

test("warning identifies successful recovery", async () => {
  const f = fixture({
    "Blockreq:eth_getTransactionReceipt": { result: null }
  });
  await f.run();
  assert.ok(f.warnings.some(m =>
    m.includes("PublicNode: eth_getTransactionReceipt: recovered")));
});

test("warning identifies refused verification", async () => {
  const f = fixture({
    "PublicNode:eth_getBlockByNumber:0x100": {
      result: { number: "0x100", hash: OTHER }
    }
  });
  await assert.rejects(f.run(), EthereumVerificationUnavailable);
  assert.ok(f.warnings.some(m => m.includes("verification refused")));
});
