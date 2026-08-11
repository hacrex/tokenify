# MemeByte 2.0 Technical Architecture

## Frontend

Recommended:
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query
- Zustand where state management is required

## Backend

- Supabase
- PostgreSQL
- Supabase Auth
- Edge Functions
- Storage
- Row Level Security

## Blockchain Layer

### Solana
- Solana client libraries
- Anchor programs where custom on-chain logic is necessary
- SPL Token / Token-2022
- Metaplex metadata
- Raydium
- Jupiter

### EVM
- Solidity
- OpenZeppelin Contracts
- Foundry
- Viem
- Wagmi

## Important Architecture Rule

Do not put all blockchain logic into frontend React components.

Create a chain abstraction:

```text
BlockchainAdapter
├── SolanaAdapter
├── EthereumAdapter
├── BaseAdapter
├── BNBAdapter
├── PolygonAdapter
├── ArbitrumAdapter
└── AvalancheAdapter
```

Each adapter exposes common operations:

```text
createToken()
getToken()
getBalance()
estimateFees()
createLiquidity()
getTransaction()
verifyContract()
```

Chain-specific functionality remains inside the adapter.

## Supabase Tables

Suggested:
- profiles
- wallets
- tokens
- token_metadata
- launches
- liquidity_pools
- transactions
- airdrops
- airdrop_recipients
- presales
- vesting_schedules
- notifications
- fee_records
- api_keys
- audit_logs

## Blockchain Workers

Use asynchronous workers for:
- Transaction indexing
- Metadata processing
- Confirmation tracking
- Analytics
- Webhooks
- Retry handling

Never rely on a single frontend request remaining open until a long blockchain process finishes.
