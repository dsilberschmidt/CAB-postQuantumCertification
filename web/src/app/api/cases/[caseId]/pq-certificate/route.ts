import { NextRequest, NextResponse } from "next/server";
import { getPQCertificate } from "@/lib/chain/pq-registry";
import { verifyPQOpening, PQVerificationFailed } from "@/lib/chain/pq-opening-verifier.mjs";
import { EthereumVerificationUnavailable } from "@/lib/chain/pq-ethereum-rpc.mjs";
import { QorechainVerificationUnavailable } from "@/lib/chain/pq-qorechain-rpc.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ caseId: string }> },
) {
  const { caseId } = await params;
  const reference = getPQCertificate(caseId);

  if (!reference) {
    return NextResponse.json({
      status: "not_certified"
    }, { status: 404 });
  }

  try {
    const result = await verifyPQOpening(caseId, reference);

    return NextResponse.json({
      status: "verified",
      ...result
    });
  } catch (error) {
    console.warn("[pq-verification]", error);

    if (error instanceof EthereumVerificationUnavailable ||
        error instanceof QorechainVerificationUnavailable) {
      return NextResponse.json({
        status: "unavailable",
        code: error.code,
        message: "Blockchain verification temporarily unavailable. Retry later."
      }, { status: 503 });
    }

    if (error instanceof PQVerificationFailed) {
      return NextResponse.json({
        status: "verification_failed",
        code: error.code,
        stage: error.stage,
        message: "Certificate verification failed."
      }, { status: 422 });
    }

    return NextResponse.json({
      status: "error",
      message: "Unexpected verification error."
    }, { status: 500 });
  }
}
