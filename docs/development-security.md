# Isolated development and security status

Date: 2026-11-27

## Development environment

- Node.js 24 in Docker.
- Image pinned by digest:
  node@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
- Non-root user, all capabilities dropped, no-new-privileges.
- Dependencies installed with lifecycle scripts disabled.
- Network disconnected during testing.
- No production credentials or wallet private keys.
- Public blockchain responses collected externally and replayed inside Docker.

## Validation

- 119 automated tests passed.
- TypeScript and Next.js production build passed.
- Cross-chain verification passed using real blockchain responses.
- API correctly handles unavailable providers.
- Certificate panel rendering tested with synthetic case data.

## Known dependency and security issues

The repository currently pins Next.js 16.3.4.
An initial npm audit reported 45 vulnerabilities, including one critical.

Updating Next.js to 16.4.6 in the isolated container reduced
the reported count to 43, with no critical findings at that time.

However, npm ls reports incompatible Zod peer dependencies
in the Reown/WalletConnect dependency tree.

An attempted offline lockfile repair did not resolve this issue.
It remains unclear whether the incompatibility predates the update.

The experimental dependency changes have not been committed.

## Deployment recommendation

This version is intended for controlled testnet demonstrations.
Do not deploy the current dependency set publicly without
reviewing outstanding security advisories and dependency conflicts.

Passing functional tests does not establish application security.

## Follow-up after the hackathon

- Establish periodic dependency and vulnerability monitoring.
- Implement controlled dependency updates.
- Add comprehensive end-to-end regression tests.
- Validate clean installations before deployment.
