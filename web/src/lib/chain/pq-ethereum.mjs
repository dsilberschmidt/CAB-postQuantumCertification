import { id, Interface } from "ethers";
import { createCertificate, REGISTRY } from "../../../scripts/pq-certificate.mjs";

const abi = new Interface([
  "event CaseOpened(bytes32 indexed caseId, bytes32 stateHash, uint256 timestamp)"
]);

export function certificateFromReceipt(caseId, ethereumTx, receipt) {
  if (!receipt || receipt.status !== "0x1")
    throw new Error("Ethereum transaction failed or missing");

  if (receipt.transactionHash !== ethereumTx)
    throw new Error("Ethereum transaction mismatch");

  const logs = receipt.logs.filter(log =>
    log.address.toLowerCase() === REGISTRY &&
    log.topics[0] === abi.getEvent("CaseOpened").topicHash &&
    log.topics[1] === id(caseId) &&
    log.removed === false
  );

  if (logs.length !== 1)
    throw new Error("Expected exactly one opening event");

  const log = logs[0];

  if (log.transactionHash !== ethereumTx ||
      log.blockNumber !== receipt.blockNumber ||
      log.blockHash !== receipt.blockHash)
    throw new Error("Inconsistent Ethereum receipt");

  const event = abi.parseLog(log);

  return createCertificate({
    caseIdHash: event.args.caseId,
    stateHash: event.args.stateHash,
    transactionHash: ethereumTx,
    blockNumber: BigInt(log.blockNumber),
    logIndex: BigInt(log.logIndex)
  });
}
