# CAB Post-Quantum Certification v1

## Scope

Certification of a CAB CaseOpened event on Ethereum Sepolia
through a hybrid-signed transaction on QoreChain Diana.

## Implementation

- Deterministic certificate using ABI encoding and Keccak-256.
- Ethereum opening event retrieved through public endpoints.
- Hybrid secp256k1 + ML-DSA-87 transaction on QoreChain.
- Public certificate verification without private keys.
- Isolated Docker environments for testing and signing.

## Reference certification

Date: 2026-11-26
Ethereum block: 11684987
QoreChain block: 10776172

Certificate hash:
0x20b0d416a014487e5442d840361f79bb0a07e1ada1b6686e8b423ee072bc28c9

QoreChain transaction:
D2E82762A0802ACC017A0F6C6D6596024A0B7BECED3C245998CEB6D9B77992D5

## Test results

- Original CAB web tests: 54 passed.
- Certificate generation tests: 3 passed.
- Certificate verification tests: 12 passed.
- Certificate registry tests: 2 passed.
- Ethereum receipt verification tests: 13 passed.
- Ethereum RPC redundancy and diagnostics tests: 19 passed.
- QoreChain RPC tests: 8 passed.
- Cross-chain integration tests: 8 passed.
- Certificate workflow tests: 4 passed.
- Total: 123 passed, 0 failed.

## Web integration

- On-demand verification from the public case page.
- Ethereum canonical block and finality checks.
- Automatic RPC fallback with diagnostic warnings.
- Independent certificate verification API.
- Distinct states for unavailable, failed and verified certificates.
- Cross-chain verification tested with real blockchain responses.
- TypeScript and Next.js build passed.
- API error handling and panel rendering tested offline.

## Operational maintenance

Ethereum providers: Blockreq and PublicNode.
QoreChain provider: api-testnet.qore.host.

Provider failures trigger automatic fallback where available.
Recovery and failure diagnostics are recorded.
Certificate references are currently registered in a static JSON file.

See development-security.md for Docker isolation and dependency limitations.

## Limitations

- Verification relies on public network endpoints.
- No independent cryptographic signature verification.
- Original Ethereum consent signatures remain ECDSA.
- Certification is not a fully post-quantum protocol.
- Browser interaction and Ethereum unavailability handling tested with simulated Upstash.
- Successful live browser verification and full end-to-end testing remain pending.
- Assisted certificate preparation and registration implemented in pq-workflow.mjs.
- Live workflow execution and registry persistence from Docker remain pending.
- Registry updates assume a single operator; concurrent writes are not supported.
- Provider availability and historical data retention are not guaranteed.
