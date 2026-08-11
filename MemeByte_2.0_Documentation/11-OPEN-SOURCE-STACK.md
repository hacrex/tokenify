# MemeByte 2.0 Open-Source Stack

## Core

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase
- PostgreSQL

## Solana

- Solana libraries
- Anchor
- SPL Token / Token-2022
- Metaplex
- Jupiter integrations
- Raydium integrations

## EVM

- Solidity
- OpenZeppelin Contracts
- Foundry
- Viem
- Wagmi

## Infrastructure

- Docker
- Kubernetes where scale requires it
- Caddy or Nginx
- Redis
- PostgreSQL
- Prometheus
- Grafana
- Loki
- OpenTelemetry

## Security

- Semgrep
- Gitleaks
- Trivy
- Dependabot/Renovate
- CodeQL where available
- cargo-audit
- npm audit as one signal, not the only security control

## Principle

Use managed services only when they materially reduce operational burden. Keep core business logic and chain adapters portable.
