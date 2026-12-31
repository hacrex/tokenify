export interface NavItem {
  to: string;
  label: string;
  hint: string;
  external?: boolean;
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const GROUPS: NavGroup[] = [
  {
    label: 'Create',
    items: [
      { to: '/create', label: 'Solana token', hint: 'Classic or Token-2022' },
      { to: '/evm?chain=ethereum', label: 'Ethereum token', hint: 'ERC-20' },
      { to: '/evm?chain=base', label: 'Base token', hint: 'ERC-20' },
      { to: '/evm?chain=bnb', label: 'BNB Chain token', hint: 'BEP-20' },
      { to: '/evm?chain=polygon', label: 'Polygon token', hint: 'ERC-20' },
      { to: '/evm?chain=arbitrum', label: 'Arbitrum token', hint: 'ERC-20' },
    ],
  },
  {
    label: 'Check',
    items: [
      { to: '/token', label: 'Token safety', hint: 'Authorities, holders, metadata' },
      { to: '/wallet-scan', label: 'Wallet scan', hint: 'Reclaim rent, spot risky tokens' },
      { to: '/lp-check', label: 'Liquidity check', hint: 'Who can pull the pool' },
    ],
  },
  {
    label: 'Grow',
    items: [
      { to: '/launch', label: 'Launch guide', hint: 'Six steps from new token to trusted launch' },
      { to: '/airdrop', label: 'Airdrop', hint: 'Send to many wallets at once' },
      { to: '/snapshot', label: 'Holder snapshot', hint: 'Export holders as CSV' },
      { to: 'https://raydium.io/liquidity-pools/?tab=standard', label: 'Create pool on Raydium', hint: 'Opens raydium.io', external: true },
      { to: 'https://raydium.io/portfolio/?position_tab=standard', label: 'Manage pools on Raydium', hint: 'Opens raydium.io', external: true },
    ],
  },
];

