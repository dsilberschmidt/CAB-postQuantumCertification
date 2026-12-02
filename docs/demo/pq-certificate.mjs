import { AbiCoder, keccak256 } from "./ethers.min.mjs";

export const DOMAIN = "CAB:CaseOpened:v1";
export const CHAIN_ID = 11155111;
export const REGISTRY = "0x0a481eeb5971ab086e3b7a2c22fe9c37f91fed6c";

export function createCertificate({
  caseIdHash, stateHash, transactionHash, blockNumber, logIndex
}) {
  const encoded = AbiCoder.defaultAbiCoder().encode(
    ["string", "uint256", "address", "bytes32", "bytes32",
     "bytes32", "uint256", "uint256"],
    [DOMAIN, CHAIN_ID, REGISTRY, caseIdHash, stateHash,
     transactionHash, blockNumber, logIndex]
  );

  const hash = keccak256(encoded);

  return {
    domain: DOMAIN,
    chainId: CHAIN_ID,
    contract: REGISTRY,
    caseIdHash,
    stateHash,
    transactionHash,
    blockNumber: BigInt(blockNumber).toString(),
    logIndex: BigInt(logIndex).toString(),
    hash,
    memo: DOMAIN + ":" + hash
  };
}