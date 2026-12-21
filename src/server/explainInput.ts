// Validation and prompt building for the AI explainer. Everything the model sees is built here
// from a fixed set of allowed fields. The browser can never send free text (token names,
// descriptions and links are deliberately NOT accepted), so there is nothing to inject into.

export const EXTENSION_NAMES = [
  'TransferFeeConfig',
  'NonTransferable',
  'PermanentDelegate',
  'TransferHook',
  'DefaultAccountState',
  'MetadataPointer',
  'TokenMetadata',
  'MintCloseAuthority',
  'InterestBearingConfig',
  'ConfidentialTransferMint',
] as const;

export type ExtensionName = (typeof EXTENSION_NAMES)[number];

export interface TokenRiskFacts {
  kind: 'token-risk';
  program: 'Token' | 'Token-2022';
  mintAuthorityActive: boolean;
  freezeAuthorityActive: boolean;
  metadataMutable: boolean | null; // null = no metadata found
  extensions: ExtensionName[];
  top1Percent: number | null;
  top10Percent: number | null;
}

export interface CreateSummaryFacts {
  kind: 'create-summary';
  standard: 'spl' | 'token2022';
  network: 'devnet' | 'mainnet';
  decimals: number;
  revokeMint: boolean;
  revokeFreeze: boolean;
  revokeUpdate: boolean;
  transferFeePercent: number | null;
  nonTransferable: boolean;
  platformFeeSol: number;
  priority: 'none' | 'fast' | 'turbo';
}

export type ExplainFacts = TokenRiskFacts | CreateSummaryFacts;

const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const pct = (v: unknown): number | null =>
  v === null ? null : typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100 ? v : NaN;

export function parseExplainFacts(input: unknown): ExplainFacts | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;

  if (o.kind === 'token-risk') {
    if (o.program !== 'Token' && o.program !== 'Token-2022') return null;
    if (!isBool(o.mintAuthorityActive) || !isBool(o.freezeAuthorityActive)) return null;
    if (o.metadataMutable !== null && !isBool(o.metadataMutable)) return null;
    if (!Array.isArray(o.extensions) || o.extensions.length > 20) return null;
    if (!o.extensions.every((e) => (EXTENSION_NAMES as readonly string[]).includes(e as string))) return null;
    const top1 = pct(o.top1Percent);
    const top10 = pct(o.top10Percent);
    if (Number.isNaN(top1) || Number.isNaN(top10)) return null;
    return {
      kind: 'token-risk',
      program: o.program,
      mintAuthorityActive: o.mintAuthorityActive,
      freezeAuthorityActive: o.freezeAuthorityActive,
      metadataMutable: o.metadataMutable as boolean | null,
      extensions: o.extensions as ExtensionName[],
      top1Percent: top1,
      top10Percent: top10,
    };
  }

  if (o.kind === 'create-summary') {
    if (o.standard !== 'spl' && o.standard !== 'token2022') return null;
    if (o.network !== 'devnet' && o.network !== 'mainnet') return null;
    if (typeof o.decimals !== 'number' || !Number.isInteger(o.decimals) || o.decimals < 0 || o.decimals > 9) return null;
    if (![o.revokeMint, o.revokeFreeze, o.revokeUpdate, o.nonTransferable].every(isBool)) return null;
    const fee = o.transferFeePercent === null ? null : pct(o.transferFeePercent);
    if (Number.isNaN(fee)) return null;
    if (typeof o.platformFeeSol !== 'number' || !(o.platformFeeSol >= 0 && o.platformFeeSol <= 10)) return null;
    if (o.priority !== 'none' && o.priority !== 'fast' && o.priority !== 'turbo') return null;
    return {
      kind: 'create-summary',
      standard: o.standard,
      network: o.network,
      decimals: o.decimals,
      revokeMint: o.revokeMint as boolean,
      revokeFreeze: o.revokeFreeze as boolean,
      revokeUpdate: o.revokeUpdate as boolean,
      transferFeePercent: fee,
      nonTransferable: o.nonTransferable as boolean,
      platformFeeSol: o.platformFeeSol,
      priority: o.priority,
    };
  }
  return null;
}

export const SYSTEM_PROMPT = [
  'You explain Solana token facts to people who are not technical.',
  'Use ONLY the facts in the user message. If something is not listed, say it is unknown.',
  'Write at most 90 words of plain sentences, no markdown, no lists, no headings.',
  'Never predict prices. Never tell anyone to buy, sell or hold. Never say a token is safe or a scam: describe what each fact means and what a careful person would check next.',
].join(' ');

const yn = (v: boolean) => (v ? 'yes' : 'no');

export function buildUserPrompt(facts: ExplainFacts): string {
  if (facts.kind === 'token-risk') {
    return [
      'Explain these on-chain facts about a token to someone deciding whether to look closer.',
      `Token program: ${facts.program}`,
      `Creator can still mint unlimited new tokens: ${yn(facts.mintAuthorityActive)}`,
      `Creator can still freeze holders' accounts: ${yn(facts.freezeAuthorityActive)}`,
      `Name, symbol and image can still be changed: ${facts.metadataMutable === null ? 'unknown (no metadata found)' : yn(facts.metadataMutable)}`,
      `Special Token-2022 features: ${facts.extensions.length ? facts.extensions.join(', ') : 'none'}`,
      `Largest holder owns: ${facts.top1Percent === null ? 'unknown' : facts.top1Percent.toFixed(1) + '%'} (may be a liquidity pool)`,
      `Top 10 holders own: ${facts.top10Percent === null ? 'unknown' : facts.top10Percent.toFixed(1) + '%'} (may include pools and exchanges)`,
    ].join('\n');
  }
  const revoked = [facts.revokeMint && 'mint', facts.revokeFreeze && 'freeze', facts.revokeUpdate && 'metadata update'].filter(Boolean);
  return [
    'Explain to a token creator, before they sign, what this transaction will do.',
    `Network: ${facts.network}${facts.network === 'devnet' ? ' (test network, no real money)' : ' (real money)'}`,
    `Token standard: ${facts.standard === 'token2022' ? 'Token-2022' : 'classic SPL'}, ${facts.decimals} decimals`,
    `Authorities permanently given up: ${revoked.length ? revoked.join(', ') : 'none (the creator keeps all control)'}`,
    `Transfer fee on every transfer: ${facts.transferFeePercent === null ? 'none' : facts.transferFeePercent + '%'}`,
    `Cannot be transferred (soulbound): ${yn(facts.nonTransferable)}`,
    `Platform fee in SOL: ${facts.platformFeeSol}`,
    `Network speed setting: ${facts.priority}`,
    'Also mention that giving up authorities is permanent, and that the wallet will show the exact cost.',
  ].join('\n');
}
