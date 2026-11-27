import { id } from "ethers";
import { readFileSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { fetchFinalizedReceipt } from "../src/lib/chain/pq-ethereum-rpc.mjs";
import { certificateFromReceipt } from "../src/lib/chain/pq-ethereum.mjs";
import { verifyPQOpening } from "../src/lib/chain/pq-opening-verifier.mjs";

const registryPath = fileURLToPath(
  new URL("../src/lib/chain/pq-certificates.json", import.meta.url)
);

function validate(caseId, ethereumTx) {
  if (!caseId || !/^0x[0-9a-fA-F]{64}$/.test(ethereumTx))
    throw new Error("Invalid caseId or Ethereum transaction");
}

export async function prepare(caseId, ethereumTx, fetchReceipt = fetchFinalizedReceipt) {
  validate(caseId, ethereumTx);
  const receipt = await fetchReceipt(ethereumTx);
  const certificate = certificateFromReceipt(caseId, ethereumTx, receipt);
  return {
    ...certificate,
    memo: `CAB:CaseOpened:v1:${certificate.hash}`
  };
}

export async function register(
  caseId, ethereumTx, qorechainTx, certificateHash,
  path = registryPath, verify = verifyPQOpening
) {
  validate(caseId, ethereumTx);
  if (!/^[0-9a-fA-F]{64}$/.test(qorechainTx) ||
      !/^0x[0-9a-f]{64}$/.test(certificateHash))
    throw new Error("Invalid certificate reference");

  const reference = {
    ethereumTx: ethereumTx.toLowerCase(),
    qorechainTx: qorechainTx.toUpperCase(),
    certificateHash
  };

  const result = await verify(caseId, reference);
  if (result.verified !== true)
    throw new Error("Certificate not verified");

  const registry = JSON.parse(readFileSync(path, "utf8"));
  const key = id(caseId);
  const previous = registry[key];

  if (previous) {
    if (!Object.keys(reference).every(k => previous[k] === reference[k]))
      throw new Error("Refusing to overwrite an existing certificate");
    return { registered: true, unchanged: true, reference };
  }

  registry[key] = reference;
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(registry, null, 2) + "\n", { flag: "wx" });
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
  return { registered: true, unchanged: false, reference };
}

if (import.meta.main) {
  try {
    const [command, ...args] = process.argv.slice(2);
    let result;
    if (command === "prepare" && args.length === 2)
      result = await prepare(...args);
    else if (command === "register" && args.length === 4)
      result = await register(...args);
    else
      throw new Error("Usage: prepare <caseId> <ethTx> | register <caseId> <ethTx> <qoreTx> <certificateHash>");
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
