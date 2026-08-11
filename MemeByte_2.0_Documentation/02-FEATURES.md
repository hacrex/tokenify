# MemeByte 2.0 Feature Specification

## A. Token Creator

### Basic
- Token name
- Symbol
- Total supply
- Decimals
- Logo
- Description
- Website
- X/Twitter
- Telegram
- Discord

### Advanced
- Mint authority
- Freeze authority
- Update authority
- Permanent delegate where applicable
- Transfer hooks where applicable
- Metadata settings
- Custom token extensions where supported

### UX
Use a 4-step wizard:

1. Token Details
2. Token Configuration
3. Review & Security
4. Sign & Launch

## B. Wallet

Support:
- Phantom
- Solflare
- Backpack
- Ledger
- MetaMask
- Rabby
- Coinbase Wallet
- WalletConnect-compatible wallets

Rules:
- Never request seed phrases
- Never request private keys
- Show connected address
- Show chain/network
- Detect network mismatch
- Allow disconnect
- Display transaction simulation/preview where possible

## C. Liquidity

- Select DEX
- Select quote asset
- Enter token liquidity amount
- Estimate required SOL/ETH/USDC/etc.
- Preview pool creation
- Display all platform and network fees
- User signs transaction
- Display pool address
- Display explorer and DEX links

## D. Token Dashboard

Display:
- Token address
- Chain
- Supply
- Decimals
- Holders
- Liquidity
- Authorities
- Creation transaction
- Metadata
- Links
- Launch status
- Risk indicators

## E. Airdrop & Multisend

- CSV import
- Address validation
- Duplicate detection
- Amount validation
- Batch transactions
- Progress indicator
- Failed transaction retry
- Final report

## F. Presale / Launchpad

- Sale token
- Payment asset
- Start/end time
- Hard cap
- Soft cap
- Min/max contribution
- Allocation
- Vesting
- Claim schedule
- Refund rules
- Admin controls

## G. AI Assistant

AI should assist, not silently execute blockchain actions.

The AI can:
- Recommend token metadata
- Generate descriptions
- Generate branding
- Explain token settings
- Explain risks
- Create marketing copy
- Build launch checklist

The AI cannot:
- Request seed phrases
- Sign transactions
- Move funds without explicit user approval
- Hide fees
- Guarantee token price or profits
