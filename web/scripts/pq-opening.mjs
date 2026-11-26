import { readFileSync } from "node:fs";
import { id, Interface, isHexString } from "ethers";
import { createCertificate, REGISTRY } from "./pq-certificate.mjs";

const caseId = process.argv[2];
if (!caseId) throw new Error("Missing caseId");

const abi = new Interface([
  "event CaseOpened(bytes32 indexed caseId, bytes32 stateHash, uint256 timestamp)"
]);

const response = JSON.parse(readFileSync(0, "utf8"));

if (response.status !== "1" || !Array.isArray(response.result))
  throw new Error("Invalid explorer response");

const logs = response.result.filter(log =>
  log.address?.toLowerCase() === REGISTRY &&
  log.topics?.[0] === abi.getEvent("CaseOpened").topicHash &&
  log.topics?.[1] === id(caseId) &&
  log.removed !== true
);

if (logs.length !== 1)
  throw new Error("Expected exactly one opening event");

const log = logs[0];
const event = abi.parseLog({
  topics: log.topics.slice(0, 2),
  data: log.data
});

if (!isHexString(log.transactionHash, 32))
  throw new Error("Invalid transaction hash");

const certificate = createCertificate({
  caseIdHash: event.args.caseId,
  stateHash: event.args.stateHash,
  transactionHash: log.transactionHash,
  blockNumber: BigInt(log.blockNumber),
  logIndex: BigInt(log.logIndex)
});

console.log(JSON.stringify(certificate, null, 2));