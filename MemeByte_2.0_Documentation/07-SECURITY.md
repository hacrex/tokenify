# MemeByte 2.0 Security Requirements

## Wallet Security

- Never store seed phrases
- Never store private keys
- Never ask users to paste private keys
- Never silently sign transactions
- Never alter destination addresses after review
- Use trusted wallet adapters
- Verify chain/network before signing

## Transaction Security

Before signing:
- Display transaction summary
- Display fee breakdown
- Display important accounts/addresses
- Simulate where supported
- Detect suspicious instructions where practical
- Require explicit confirmation for irreversible actions

## Smart Contract Security

Solana:
- Anchor account constraints
- PDA validation
- Signer checks
- Arithmetic safety
- CPI validation
- Upgrade authority management
- Program upgrade policy

EVM:
- OpenZeppelin Contracts
- AccessControl
- Ownable2Step where appropriate
- ReentrancyGuard where applicable
- Pausable where appropriate
- SafeERC20
- Custom errors
- Foundry tests and fuzzing

## Backend

- Supabase Row Level Security
- Least-privilege service roles
- Never expose service-role keys in frontend
- Validate every request
- Rate limit expensive operations
- CAPTCHA/Turnstile for abuse-prone endpoints
- Audit logs
- Secrets in environment/secret manager

## Fees

Never hide:
- Network fees
- Priority fees
- MemeByte fees
- DEX/pool fees
- Any third-party fees

Display total estimated cost before wallet signing.

## Supply Chain

- Dependabot/Renovate
- npm/pnpm lockfile
- SBOM
- Dependency scanning
- Secret scanning
- SAST
- Container scanning if containers are used
- Reproducible builds where practical

## Production Controls

- Mainnet deployment checklist
- Multi-signature admin treasury
- Restricted program upgrade authority
- Separate dev/staging/mainnet credentials
- Incident response plan
- Backup and recovery testing
