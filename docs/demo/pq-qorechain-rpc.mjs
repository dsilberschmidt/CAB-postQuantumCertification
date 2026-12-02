const API = "https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/";

export class QorechainVerificationUnavailable extends Error {
  constructor(message) {
    super(message);
    this.name = "QorechainVerificationUnavailable";
    this.code = "QORECHAIN_UNAVAILABLE";
  }
}

export async function fetchQorechainCertificate(txHash, fetcher = fetch) {
  if (typeof txHash !== "string" || !/^[a-fA-F0-9]{64}$/.test(txHash))
    throw new Error("Invalid QoreChain transaction hash");

  try {
    const response = await fetcher(API + txHash.toUpperCase(), {
      method: "GET",
      signal: AbortSignal.timeout(10000),
      redirect: "error",
      cache: "no-store"
    });

    if (!response.ok)
      throw new Error("HTTP status " + response.status);

    const data = await response.json();

    if (!data?.tx?.body || !data?.tx_response)
      throw new Error("Missing transaction data");

    if (data.tx_response.txhash !== txHash.toUpperCase())
      throw new Error("Transaction hash mismatch");

    return data;
  } catch (error) {
    throw new QorechainVerificationUnavailable(
      "QoreChain certificate lookup failed: " + error.message
    );
  }
}
