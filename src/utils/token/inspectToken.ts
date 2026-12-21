
import { Connection, PublicKey } from '@solana/web3.js';
import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getExtensionTypes,
  getMint,
  getTokenMetadata,
} from '@solana/spl-token';
import { Metadata, PROGRAM_ID as METADATA_PROGRAM_ID } from '@metaplex-foundation/mpl-token-metadata';

export type FlagLevel = 'good' | 'warn' | 'bad';

export interface SafetyFlag {
  id: string;
  level: FlagLevel;
  title: string;
  detail: string;
}

export interface HolderShare {
  address: string;
  amount: string; // raw units as string
  percent: number; // 0-100 of total supply
}

export interface TokenReport {
  mint: string;
  program: 'Token' | 'Token-2022';
  decimals: number;
  supplyRaw: string;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  metadata: {
    pda: string;
    name: string;
    symbol: string;
    uri: string;
    isMutable: boolean;
    updateAuthority: string;
  } | null;
  extensions: string[];
  topHolders: HolderShare[];
  top1Percent: number;
  top10Percent: number;
  flags: SafetyFlag[];
}

// Metaplex pads strings with NUL characters
const clean = (value: string): string => value.replace(/\0+$/g, '').trim();

export const metadataPda = (mint: PublicKey): PublicKey =>
  PublicKey.findProgramAddressSync(
    [Buffer.from('metadata'), METADATA_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    METADATA_PROGRAM_ID
  )[0];

// Token-2022 extensions that change how a token behaves in ways buyers should know about
const RISKY_EXTENSIONS: Partial<Record<ExtensionType, { title: string; detail: string }>> = {
  [ExtensionType.PermanentDelegate]: {
    title: 'Permanent delegate',
    detail: 'A permanent delegate can move or burn tokens from ANY holder. This is a serious rug-pull risk.',
  },
  [ExtensionType.TransferHook]: {
    title: 'Transfer hook',
    detail: 'Custom code runs on every transfer and can block or alter transfers.',
  },
  [ExtensionType.TransferFeeConfig]: {
    title: 'Transfer fee',
    detail: 'A fee is taken on every transfer. Check the rate before buying.',
  },
  [ExtensionType.DefaultAccountState]: {
    title: 'Default account state',
    detail: 'New token accounts may start frozen until the authority thaws them.',
  },
  [ExtensionType.NonTransferable]: {
    title: 'Non-transferable',
    detail: 'Tokens cannot be transferred or sold.',
  },
};

/**
 * Read-only on-chain safety report for any SPL or Token-2022 mint. Needs only the public mint
 * address, never a signature. Flags are heuristics to prompt closer review, not a guarantee.
 */
export async function inspectToken(connection: Connection, mintAddress: string): Promise<TokenReport> {
  let mintKey: PublicKey;
  try {
    mintKey = new PublicKey(mintAddress.trim());
  } catch {
    throw new Error('That is not a valid Solana address.');
  }

  const accountInfo = await connection.getAccountInfo(mintKey, 'confirmed');
  if (!accountInfo) {
    throw new Error('No account found at that address on this network.');
  }

  let programId: PublicKey;
  if (accountInfo.owner.equals(TOKEN_PROGRAM_ID)) programId = TOKEN_PROGRAM_ID;
  else if (accountInfo.owner.equals(TOKEN_2022_PROGRAM_ID)) programId = TOKEN_2022_PROGRAM_ID;
  else throw new Error('That address is not a token mint.');

  const mint = await getMint(connection, mintKey, 'confirmed', programId);
  const supply = mint.supply;

  // Extensions (Token-2022 only)
  const extensionTypes = programId.equals(TOKEN_2022_PROGRAM_ID) ? getExtensionTypes(mint.tlvData) : [];

  // On-chain metadata (Metaplex)
  let metadata: TokenReport['metadata'] = null;
  const pda = metadataPda(mintKey);
  if (programId.equals(TOKEN_2022_PROGRAM_ID) && extensionTypes.includes(ExtensionType.TokenMetadata)) {
    // Token-2022 keeps name, symbol and link inside the mint itself
    try {
      const native = await getTokenMetadata(connection, mintKey, 'confirmed', programId);
      if (native) {
        metadata = {
          pda: mintKey.toBase58(),
          name: clean(native.name),
          symbol: clean(native.symbol),
          uri: clean(native.uri),
          isMutable: Boolean(native.updateAuthority),
          updateAuthority: native.updateAuthority?.toBase58() ?? '',
        };
      }
    } catch {
      // fall through to the "no metadata" warning
    }
  }
  if (!metadata) {
  try {
    const meta = await Metadata.fromAccountAddress(connection, pda, 'confirmed');
    metadata = {
      pda: pda.toBase58(),
      name: clean(meta.data.name),
      symbol: clean(meta.data.symbol),
      uri: clean(meta.data.uri),
      isMutable: meta.isMutable,
      updateAuthority: meta.updateAuthority.toBase58(),
    };
  } catch {
    // No Metaplex metadata account (Token-2022 may use its own metadata extension)
  }
  }

  // Top holders. Note: this includes liquidity pools and exchange wallets, so a high number is
  // a prompt to look closer, not proof of a problem.
  const topHolders: HolderShare[] = [];
  try {
    const largest = await connection.getTokenLargestAccounts(mintKey, 'confirmed');
    for (const account of largest.value.slice(0, 10)) {
      const amount = BigInt(account.amount);
      const percent = supply > BigInt(0) ? Number((amount * BigInt(10000)) / supply) / 100 : 0;
      topHolders.push({ address: account.address.toBase58(), amount: account.amount, percent });
    }
  } catch {
    // Some RPCs rate limit this call; the report is still useful without it
  }
  const top1Percent = topHolders[0]?.percent ?? 0;
  const top10Percent = Math.min(100, topHolders.reduce((sum, h) => sum + h.percent, 0));

  const flags = buildFlags({
    mintAuthority: mint.mintAuthority?.toBase58() ?? null,
    freezeAuthority: mint.freezeAuthority?.toBase58() ?? null,
    metadata,
    extensionTypes,
    top1Percent,
    top10Percent,
    hasHolderData: topHolders.length > 0,
  });

  return {
    mint: mintKey.toBase58(),
    program: programId.equals(TOKEN_2022_PROGRAM_ID) ? 'Token-2022' : 'Token',
    decimals: mint.decimals,
    supplyRaw: supply.toString(),
    mintAuthority: mint.mintAuthority?.toBase58() ?? null,
    freezeAuthority: mint.freezeAuthority?.toBase58() ?? null,
    metadata,
    extensions: extensionTypes.map((t) => ExtensionType[t] ?? String(t)),
    topHolders,
    top1Percent,
    top10Percent,
    flags,
  };
}

function buildFlags(input: {
  mintAuthority: string | null;
  freezeAuthority: string | null;
  metadata: TokenReport['metadata'];
  extensionTypes: ExtensionType[];
  top1Percent: number;
  top10Percent: number;
  hasHolderData: boolean;
}): SafetyFlag[] {
  const flags: SafetyFlag[] = [];

  flags.push(
    input.mintAuthority
      ? {
          id: 'mint-authority',
          level: 'bad',
          title: 'Mint authority is still active',
          detail: 'The authority holder can create unlimited new tokens at any time, diluting every holder.',
        }
      : {
          id: 'mint-authority',
          level: 'good',
          title: 'Mint authority revoked',
          detail: 'No one can create new tokens. The supply is fixed.',
        }
  );

  flags.push(
    input.freezeAuthority
      ? {
          id: 'freeze-authority',
          level: 'warn',
          title: 'Freeze authority is still active',
          detail: 'The authority holder can freeze any holder\'s token account so they cannot sell.',
        }
      : {
          id: 'freeze-authority',
          level: 'good',
          title: 'Freeze authority revoked',
          detail: 'No one can freeze holder accounts.',
        }
  );

  if (!input.metadata) {
    flags.push({
      id: 'metadata',
      level: 'warn',
      title: 'No Metaplex metadata found',
      detail: 'Wallets may show this token as "Unknown". It may use a different metadata standard.',
    });
  } else if (input.metadata.isMutable) {
    flags.push({
      id: 'metadata',
      level: 'warn',
      title: 'Metadata can still be changed',
      detail: 'The update authority can change the name, symbol and image after launch.',
    });
  } else {
    flags.push({
      id: 'metadata',
      level: 'good',
      title: 'Metadata is immutable',
      detail: 'The name, symbol and image can no longer be changed.',
    });
  }

  for (const type of input.extensionTypes) {
    const risky = RISKY_EXTENSIONS[type];
    if (risky) {
      flags.push({ id: `ext-${type}`, level: 'bad', title: risky.title, detail: risky.detail });
    }
  }

  if (input.hasHolderData) {
    if (input.top1Percent >= 50) {
      flags.push({
        id: 'concentration',
        level: 'bad',
        title: `Largest holder owns ${input.top1Percent.toFixed(1)}%`,
        detail: 'One account holds half the supply. It may be a liquidity pool or exchange, so check what it is.',
      });
    } else if (input.top10Percent >= 70) {
      flags.push({
        id: 'concentration',
        level: 'warn',
        title: `Top 10 holders own ${input.top10Percent.toFixed(1)}%`,
        detail: 'Supply is concentrated. Liquidity pools and exchange wallets are included in this figure.',
      });
    } else {
      flags.push({
        id: 'concentration',
        level: 'good',
        title: `Top 10 holders own ${input.top10Percent.toFixed(1)}%`,
        detail: 'Supply is reasonably spread out among the largest accounts.',
      });
    }
  }

  return flags;
}
