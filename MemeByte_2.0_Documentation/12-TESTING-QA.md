# MemeByte 2.0 Testing & QA

## Frontend

- Unit tests
- Component tests
- Playwright E2E
- Accessibility testing

## Blockchain

Devnet/testnet testing before mainnet:
- Token creation
- Metadata
- Authorities
- Airdrop
- Liquidity
- Failure/retry flows
- Wallet rejection
- Insufficient balance
- Wrong network
- Transaction expiry

## Smart Contracts

Solana:
- Anchor tests
- Negative account tests
- Fuzzing/property tests where appropriate

EVM:
- Foundry unit tests
- Fuzz tests
- Invariant tests
- Static analysis

## Release Gates

No production release if:
- Critical security issue exists
- Mainnet transaction flow is untested
- Fee calculation is unverified
- Wallet signing preview is incorrect
- Database migration is not reversible/validated
- Monitoring is unavailable
