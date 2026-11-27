import { certificateFromReceipt } from "./pq-ethereum.mjs";
import { fetchFinalizedReceipt } from "./pq-ethereum-rpc.mjs";
import { fetchQorechainCertificate } from "./pq-qorechain-rpc.mjs";
import { verifyCertificate } from "../../../scripts/pq-verify.mjs";

export class PQVerificationFailed extends Error {
  constructor(stage, message) {
    super(message);
    this.name = "PQVerificationFailed";
    this.code = "PQ_VERIFICATION_FAILED";
    this.stage = stage;
  }
}

export async function verifyPQOpening(caseId, reference, {
  fetchReceipt = fetchFinalizedReceipt,
  fetchCertificate = fetchQorechainCertificate,
  diagnostic = message => console.warn(message)
} = {}) {
  const warnings = [];

  const receipt = await fetchReceipt(
    reference.ethereumTx,
    undefined,
    message => {
      warnings.push(message);
      diagnostic(message);
    }
  );

  let certificate;

  try {
    certificate = certificateFromReceipt(
      caseId, reference.ethereumTx, receipt
    );

    if (certificate.hash !== reference.certificateHash)
      throw new Error("Opening certificate hash mismatch");
  } catch (error) {
    throw new PQVerificationFailed("Ethereum", error.message);
  }

  const response = await fetchCertificate(reference.qorechainTx);

  let attestation;

  try {
    attestation = verifyCertificate(
      response, reference.qorechainTx, certificate.hash
    );
  } catch (error) {
    throw new PQVerificationFailed("QoreChain", error.message);
  }

  return {
    verified: true,
    certificate,
    attestation,
    warnings
  };
}
