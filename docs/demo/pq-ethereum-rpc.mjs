const BLOCKREQ = {
  name: "Blockreq",
  url: "https://ethereum-sepolia-rpc.blockreq.com/v1/rpc/public"
};

const PUBLICNODE = {
  name: "PublicNode",
  url: "https://ethereum-sepolia-rpc.publicnode.com"
};

const RECEIPT_PROVIDERS = [BLOCKREQ, PUBLICNODE];
const BLOCK_PROVIDERS = [PUBLICNODE, BLOCKREQ];

const isHash = v => typeof v === "string" && /^0x[0-9a-fA-F]{64}$/.test(v);
const isQuantity = v => typeof v === "string" && /^0x[0-9a-fA-F]+$/.test(v);

export class EthereumVerificationUnavailable extends Error {
  constructor(message) {
    super(message);
    this.name = "EthereumVerificationUnavailable";
    this.code = "ETHEREUM_UNAVAILABLE";
  }
}

export async function fetchFinalizedReceipt(
  ethereumTx,
  fetcher = fetch,
  diagnostic = message => console.warn(message)
) {
  if (!isHash(ethereumTx))
    throw new Error("Invalid Ethereum transaction hash");

  const checkedChains = new Map();
  const deadline = AbortSignal.timeout(25000);

  async function rpc(provider, method, params = []) {
    const response = await fetcher(provider.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.any([deadline, AbortSignal.timeout(5000)]),
      redirect: "error",
      cache: "no-store"
    });

    if (!response.ok)
      throw new Error("HTTP failure");

    const body = await response.json();

    if (body.error)
      throw new Error("RPC error " + (Number.isInteger(body.error.code)
        ? body.error.code : "unknown"));

    if (body.id !== 1 || body.jsonrpc !== "2.0")
      throw new Error("Invalid RPC response");

    return body.result;
  }

  async function checkChain(provider) {
    if (!checkedChains.has(provider.name)) {
      checkedChains.set(provider.name, (async () => {
        if (await rpc(provider, "eth_chainId") !== "0xaa36a7")
          throw new Error("Unexpected Ethereum chain");
      })());
    }

    await checkedChains.get(provider.name);
  }

  async function query(providers, method, params, valid) {
    const failures = [];

    for (const provider of providers) {
      try {
        await checkChain(provider);
        const result = await rpc(provider, method, params);

        if (!valid(result))
          throw new Error("Missing or unusable result");

        if (failures.length)
          diagnostic(`${provider.name}: ${method}: recovered after ${failures.length} failure(s)`);

        return result;
      } catch (error) {
        const message = `${provider.name}: ${method}: ${error.message}`;
        failures.push(message);
        diagnostic(message);
      }
    }

    throw new EthereumVerificationUnavailable(failures.join("; "));
  }

  const receipt = await query(
    RECEIPT_PROVIDERS,
    "eth_getTransactionReceipt",
    [ethereumTx],
    r => r && r.transactionHash === ethereumTx &&
      isQuantity(r.blockNumber) && isHash(r.blockHash)
  );

  await query(
    BLOCK_PROVIDERS,
    "eth_getBlockByNumber",
    ["finalized", false],
    b => b && isQuantity(b.number) && isHash(b.hash) &&
      BigInt(b.number) >= BigInt(receipt.blockNumber)
  );

  const block = await query(
    BLOCK_PROVIDERS,
    "eth_getBlockByNumber",
    [receipt.blockNumber, false],
    b => b && isQuantity(b.number) && isHash(b.hash)
  );

  if (block.number !== receipt.blockNumber ||
      block.hash !== receipt.blockHash)
    {
      diagnostic("Ethereum canonical block mismatch: verification refused");
      throw new EthereumVerificationUnavailable(
        "Ethereum canonical block mismatch"
      );
    }

  return receipt;
}
