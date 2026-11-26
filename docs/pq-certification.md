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
- Total: 69 passed, 0 failed.

## Limitations

- Verification relies on public network endpoints.
- No independent cryptographic signature verification.
- Original Ethereum consent signatures remain ECDSA.
- Certification is not a fully post-quantum protocol.
- Web integration and end-to-end testing remain pending.