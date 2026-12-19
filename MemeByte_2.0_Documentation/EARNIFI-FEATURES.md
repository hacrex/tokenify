# Earnifi Feature Reference

Reference for borrowing Earnifi (earni.fi) ideas into MemeByte. Facts come from public sources gathered in this chat. Items marked **(unverified)** come only from a YouTube Short transcript or the founder's own claims.

## 1. What Earnifi is

A Web3 notification tool by Dawson Botsford. A user pastes a public wallet address and sees airdrops and other claimable assets they never collected. Launched February 2021, built by one person, acquired by Bankless in November 2022 (terms undisclosed).

## 2. Feature list

### Core lookup
- Paste any public wallet address. No wallet connection, no signature, no seed phrase.
- Scans about 2,000 assets in a few seconds.
- Chains: Ethereum and Cosmos at launch, later BSC, Polygon, Arbitrum, Optimism and other EVM chains.
- Results show what is claimable now, with a link to the project's own claim page.
- Claiming happens on the project's site. Earnifi adds no claim fee.

### What it detects
- Unclaimed token airdrops
- POAPs
- NFT mints and whitelists
- Token gates
- Expiring ENS names (ENS partnership)

### Notifications
- Free signup to get alerts about future airdrops for your addresses.
- Channels: email and mobile push.
- Push Protocol handles delivery (100,000+ messages sent), so no user data needs to be stored.
- **Email rule (unverified):** only email when money is actually waiting. High open rates because every email is about real value.

### Monetization
- Free tier: check current airdrops, get basic alerts.
- Premium: about $21/month. Tracks up to 10 Ethereum addresses and reveals hidden airdrops that free users cannot see.
- Paywall design: free scan shows how much is waiting, paying reveals where it is and how to claim it.
- Also sold lifetime deals.
- Developer API, affiliate program, and a way for projects to promote airdrops.

### Distribution and trust
- Launched with a short Twitter demo video of a wallet with a pile of unclaimed money.
- Open-source work (his own Ethereum library, essential-eth).
- Safe by design: read-only public data.

## 3. Numbers (treat as founder-reported)

| Claim | Status |
|---|---|
| 250,000+ free users, 5,000 paid, $1M+ annual recurring revenue | Founder-reported |
| $150M notified to users, later $1B | Value notified, not money claimed |
| Built in about 5 hours | Founder claim |
| 10,000 signups in 2 days (unverified) | Short transcript only |
| Customers recover about $750 on average (unverified) | Short transcript only |
| 50,000+ claimed in first 36 hours | Early press write-up |

## 4. How it works (general pattern, internals not public)

1. Keep a registry of known airdrops and claim sources.
2. For each address, check eligibility against the project's published list. Many use a Merkle tree, so the checker queries it with the public address and returns a claim link.
3. One 0x address is the same on every EVM chain, so one scan covers many networks.
4. A scheduled job re-checks tracked addresses and sends an alert when a new item appears.
5. The paywall gates the claim details, not the existence of the money.

## 5. Ideas for MemeByte (my suggestions, not from sources)

| Earnifi idea | MemeByte version |
|---|---|
| Paste address, see what is owed | "Check my wallet" page: tokens you created, authorities you still hold, claimable airdrops from MemeByte launches |
| Free scan, paid reveal | Free token health check, paid details and monitoring |
| Alert only when value exists | Alert only on real events: mint authority still active, large holder moves, liquidity pulled |
| Track many addresses | Creator dashboard watching several mints and wallets |
| Claim redirect, no fees | Airdrop claim pages that hand off to the official claim flow |
| Developer API | Public read API for token safety data |

### Suggested build order
1. Wallet lookup page (read-only, no connect).
2. Token health scan: mint authority, freeze authority, mutable metadata, top holder concentration.
3. Email or push alerts for watched mints.
4. Premium tier: multi-address watchlist.
5. Claim pages for MemeByte airdrops.

### Safety rules to copy
- Public address only. Never ask for seed phrases or private keys.
- Never require a signature just to view results.
- Send users to the official claim page and show the real URL.

## 6. Sources

- https://www.starterstory.com/businesses/earnifi
- https://www.starterstory.com/businesses/earnifi/monetization
- https://push.org/blog/earnifi-never-miss-an-airdrop-with-push-notifications
- https://defirate.com/claimable-airdrop-finder/
- https://alchemy.com/dapps/earnifi
- https://getblock.io/marketplace/projects/earnifi/
- https://www.spark.money/tools/crypto-airdrop-tracker-comparison
- https://cryptolinks.com/2276/earni
- https://www.github.com/sponsors/dawsbot
- https://dextools.io/tutorials/airdrop-checker-safety-guide
