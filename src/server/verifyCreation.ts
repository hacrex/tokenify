// Server-side check of a token creation transaction. Pure functions (no network, no browser
// APIs) so they can be unit tested and run inside a Netlify function.
//
// Input is a transaction fetched with `getTransaction` and encoding "jsonParsed".

export interface FeeConfig {
  version: number;
  feeReceiver: string;
  /** one flat fee, due when at least one authority is revoked; covers every revocation */
  flatFeeLamports: bigint;
}

export interface ParsedInstruction {
  program?: string;
  programId?: string;
  parsed?: { type?: string; info?: Record<string, unknown> };
}

export interface ParsedTransactionLike {
  meta: { err: unknown } | null;
  transaction: {
    message: {
      accountKeys: ({ pubkey: string; signer?: boolean } | string)[];
      instructions: ParsedInstruction[];
    };
  };
}

export type VerifyStatus = 'ok' | 'underpaid' | 'overpaid';

export type VerifyResult =
  | { valid: false; reason: string }
  | {
      valid: true;
      creator: string;
      mint: string;
      tokenProgram: string;
      mintAuthorityRevoked: boolean;
      freezeAuthorityRevoked: boolean;
      paidLamports: bigint;
      expectedMinLamports: bigint;
      expectedMaxLamports: bigint;
      status: VerifyStatus;
    };

const TOKEN_PROGRAMS = new Set([
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
]);

const keyOf = (key: { pubkey: string } | string): string => (typeof key === 'string' ? key : key.pubkey);

/**
 * Decide whether a confirmed transaction is a MemeByte token creation, and whether the fee that
 * went to the fee wallet matches the fee configuration.
 *
 * Fee rule: one flat fee when at least one authority (mint, freeze, update) is revoked, nothing
 * when all are kept. Mint and freeze revocation is readable from the transaction. Update-authority
 * revocation lives inside the metadata program's data, so when neither mint nor freeze was revoked
 * the fee is "either": the accepted range is [0, fee]. Otherwise exactly the flat fee is due.
 */
export function verifyCreationTransaction(tx: ParsedTransactionLike | null, config: FeeConfig): VerifyResult {
  if (!tx) return { valid: false, reason: 'Transaction not found.' };
  if (tx.meta?.err) return { valid: false, reason: 'Transaction failed on-chain.' };

  const { accountKeys, instructions } = tx.transaction.message;
  const creator = accountKeys.length ? keyOf(accountKeys[0]) : null;
  if (!creator) return { valid: false, reason: 'Transaction has no fee payer.' };

  let mint: string | null = null;
  let tokenProgram: string | null = null;
  let freezeSet = false;
  let mintRevoked = false;
  let paid = BigInt(0);

  for (const ix of instructions) {
    const type = ix.parsed?.type;
    const info = ix.parsed?.info ?? {};

    if (ix.programId && TOKEN_PROGRAMS.has(ix.programId)) {
      if (type === 'initializeMint' || type === 'initializeMint2') {
        if (mint) return { valid: false, reason: 'More than one token created in one transaction.' };
        mint = String(info.mint);
        tokenProgram = ix.programId;
        freezeSet = Boolean(info.freezeAuthority);
      }
      if (type === 'setAuthority' && info.authorityType === 'mintTokens' && !info.newAuthority && info.mint === mint) {
        mintRevoked = true;
      }
    }

    if (ix.program === 'system' && type === 'transfer') {
      if (info.destination === config.feeReceiver && info.source === creator) {
        paid += BigInt(String(info.lamports));
      }
    }
  }

  if (!mint || !tokenProgram) return { valid: false, reason: 'No token creation found in this transaction.' };

  const freezeRevoked = !freezeSet;
  const certainlyRevoked = mintRevoked || freezeRevoked;
  const min = certainlyRevoked ? config.flatFeeLamports : BigInt(0);
  const max = config.flatFeeLamports;
  const status: VerifyStatus = paid < min ? 'underpaid' : paid > max ? 'overpaid' : 'ok';

  return {
    valid: true,
    creator,
    mint,
    tokenProgram,
    mintAuthorityRevoked: mintRevoked,
    freezeAuthorityRevoked: freezeRevoked,
    paidLamports: paid,
    expectedMinLamports: min,
    expectedMaxLamports: max,
    status,
  };
}
