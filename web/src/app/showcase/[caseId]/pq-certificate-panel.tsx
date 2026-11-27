"use client";

import { useState } from "react";

type VerificationResult = {
  status: string;
  verified?: boolean;
  code?: string;
  stage?: string;
  certificate?: { hash: string; transactionHash: string };
  attestation?: { transaction: string; certifier: string };
  warnings?: string[];
};

export function PQCertificatePanel({ caseId, registered }: {
  caseId: string;
  registered: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);

  async function verify() {
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(
        `/api/cases/${encodeURIComponent(caseId)}/pq-certificate`,
        {
          cache: "no-store",
          signal: AbortSignal.timeout(45000)
        }
      );

      const data: VerificationResult = await response.json();

      if (data.status === "verified" &&
          (!response.ok || data.verified !== true ||
           !data.certificate || !data.attestation))
        throw new Error("Invalid verification response");

      setResult(data);
    } catch {
      setResult({ status: "unavailable", code: "REQUEST_FAILED" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white px-6 py-5 shadow-sm">
      <h2 className="text-base font-semibold text-stone-900">
        Post-Quantum Certification
      </h2>

      <p className="mt-2 text-sm text-stone-600">
        Ethereum opening certified through QoreChain hybrid signatures.
      </p>

      {!registered ? (
        <p className="mt-4 text-sm text-stone-500">
          No certificate registered for this case yet.
        </p>
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={verify}
          className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Verifying both blockchains..." : "Verify Post-Quantum Certificate"}
        </button>
      )}

      <div aria-live="polite">
        {result?.status === "verified" && result.verified && (
          <div className="mt-4 space-y-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Certificate verified</p>
            <p>Finalized Ethereum opening and QoreChain network attestation confirmed.</p>
            <p className="break-all font-mono text-xs">
              Certificate: {result.certificate?.hash}
            </p>
            <p className="break-all font-mono text-xs">
              Ethereum transaction: {result.certificate?.transactionHash}
            </p>
            <p className="break-all font-mono text-xs">
              QoreChain transaction: {result.attestation?.transaction}
            </p>
            <p className="break-all font-mono text-xs">
              Certifier: {result.attestation?.certifier}
            </p>
            <p className="text-xs">
              Hybrid signature validation is attested by QoreChain.
            </p>
          </div>
        )}

        {result?.status === "unavailable" && (
          <div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Verification temporarily unavailable</p>
            <p>This does not mean the certificate is invalid. Please retry later.</p>
            <p className="mt-2 font-mono text-xs">{result.code}</p>
          </div>
        )}

        {result?.status === "verification_failed" && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-900">
            <p className="font-semibold">Certificate verification failed</p>
            <p>Verification stage: {result.stage}</p>
          </div>
        )}

        {result?.status === "not_certified" && (
          <p className="mt-4 text-sm text-stone-500">No certificate registered.</p>
        )}

        {result?.status === "error" && (
          <p className="mt-4 text-sm text-red-900">Unexpected verification error.</p>
        )}

        {!!result?.warnings?.length && (
          <div className="mt-4 rounded-lg bg-amber-50 p-4 text-xs text-amber-900">
            <p className="mb-2 font-semibold">RPC diagnostics</p>
            {result.warnings.map((warning, index) => (
              <p key={index} className="break-words">{warning}</p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
