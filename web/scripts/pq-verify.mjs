import { readFileSync } from "node:fs";

const SIGNER = "qor1x2q6lgf9mlnxs03p6tmhgn2euge30whgfuusj8";

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function signatureLength(value) {
  if (typeof value !== "string") return 0;
  const bytes = Buffer.from(value, "base64");
  return bytes.toString("base64") === value ? bytes.length : 0;
}

export function verifyCertificate(response, expectedTx, expectedHash) {
  const tx = response.tx;
  const receipt = response.tx_response;

  check(/^[a-fA-F0-9]{64}$/.test(expectedTx), "Invalid tx hash");
  check(/^0x[a-f0-9]{64}$/.test(expectedHash), "Invalid certificate hash");

  check(receipt?.code === 0, "Transaction failed");
  check(receipt.txhash === expectedTx.toUpperCase(), "Wrong transaction");

  const memo = "CAB:CaseOpened:v1:" + expectedHash;
  check(tx?.body?.memo === memo, "Certificate mismatch");

  const hybrid = tx.body.extension_options?.find(
    x => x["@type"] === "/qorechain.pqc.v1.PQCHybridSignature"
  );

  check(hybrid?.algorithm_id === 1, "Wrong PQ algorithm");
  check(signatureLength(hybrid.pqc_signature) === 4627, "Invalid PQ signature");
  check(signatureLength(tx.signatures?.[0]) === 64, "Invalid classical signature");

  const event = receipt.events?.find(
    x => x.type === "pqc_hybrid_verify"
  );

  const attr = key => event?.attributes?.find(a => a.key === key)?.value;

  check(attr("status") === "verified", "Hybrid verification failed");
  check(attr("algorithm_id") === "dilithium5", "Wrong verified algorithm");
  check(attr("address") === SIGNER, "Unrecognized certifier");

  return {
    verified: true,
    transaction: receipt.txhash,
    block: receipt.height,
    certifier: SIGNER,
    memo,
    verification: "QoreChain network attestation"
  };
}

if (import.meta.main) {
  const response = JSON.parse(readFileSync(0, "utf8"));
  const result = verifyCertificate(response, process.argv[2], process.argv[3]);
  console.log(JSON.stringify(result, null, 2));
}