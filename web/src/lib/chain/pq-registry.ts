import { id } from "ethers";
import certificates from "./pq-certificates.json" with { type: "json" };

export interface PQCertificateReference {
  ethereumTx: string;
  qorechainTx: string;
  certificateHash: string;
}

const registry: Record<string, PQCertificateReference> = certificates;

export function getPQCertificate(caseId: string): PQCertificateReference | null {
  return registry[id(caseId)] ?? null;
}
