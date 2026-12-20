import { Connection, PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js';
import {
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createInitializeNonTransferableMintInstruction,
  createInitializeTransferFeeConfigInstruction,
  getMintLen,
} from '@solana/spl-token';
import {
  createInitializeInstruction as createInitializeMetadataInstruction,
  createUpdateAuthorityInstruction,
  pack,
} from '@solana/spl-token-metadata';
import type { TokenParams } from '@/types/token';
import { U64_MAX, toRawAmount } from './amounts';

export const isToken2022 = (params: Pick<TokenParams, 'standard'>): boolean => params.standard === 'token2022';

export interface TransferFeeSettings {
  basisPoints: number;
  maxFeeRaw: bigint;
  lockConfig: boolean;
}

/** Resolve the user's transfer fee choice. Returns null when no fee is configured. */
export function getTransferFeeSettings(params: TokenParams): TransferFeeSettings | null {
  const fee = params.transferFee;
  if (!isToken2022(params) || !fee || !fee.basisPoints) return null;
  const maxText = fee.maxFee?.trim();
  return {
    basisPoints: fee.basisPoints,
    // Blank means "no cap": the percentage always applies
    maxFeeRaw: maxText ? toRawAmount(maxText, params.decimals) : U64_MAX,
    lockConfig: Boolean(fee.lockConfig),
  };
}

export function mintExtensionTypes(params: TokenParams): ExtensionType[] {
  if (!isToken2022(params)) return [];
  const types: ExtensionType[] = [ExtensionType.MetadataPointer];
  if (getTransferFeeSettings(params)) types.push(ExtensionType.TransferFeeConfig);
  if (params.nonTransferable) types.push(ExtensionType.NonTransferable);
  return types;
}

/**
 * Instructions that create and initialise a Token-2022 mint with the chosen extensions and
 * native on-chain metadata (no Metaplex account needed).
 *   create: allocates the mint account (goes first, so the fee transfer can follow it)
 *   init:   extension setup, mint initialisation, metadata. All must run before minting.
 */
export async function buildToken2022MintInstructions(args: {
  connection: Connection;
  payer: PublicKey;
  mint: PublicKey;
  params: TokenParams;
  revokeFreeze: boolean;
  revokeUpdate: boolean;
}): Promise<{ create: TransactionInstruction; init: TransactionInstruction[] }> {
  const { connection, payer, mint, params, revokeFreeze, revokeUpdate } = args;
  const programId = TOKEN_2022_PROGRAM_ID;
  const types = mintExtensionTypes(params);
  const fee = getTransferFeeSettings(params);

  const metadata = {
    mint,
    name: params.name.trim(),
    symbol: params.symbol.trim(),
    uri: params.metadataUri ?? '',
    additionalMetadata: [] as (readonly [string, string])[],
    updateAuthority: payer,
  };

  // The account is allocated for the extensions only; Token-2022 grows it when the metadata is
  // written, so the rent for the full size must already be in the account.
  const mintLen = getMintLen(types);
  const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);

  const create = SystemProgram.createAccount({
    fromPubkey: payer,
    newAccountPubkey: mint,
    space: mintLen,
    lamports,
    programId,
  });

  const init: TransactionInstruction[] = [
    // Metadata pointer: the mint stores its own metadata. A null authority makes that permanent.
    createInitializeMetadataPointerInstruction(mint, revokeUpdate ? null : payer, mint, programId),
  ];
  if (fee) {
    init.push(
      createInitializeTransferFeeConfigInstruction(
        mint,
        fee.lockConfig ? null : payer,
        payer, // collects the withheld fees
        fee.basisPoints,
        fee.maxFeeRaw,
        programId
      )
    );
  }
  if (params.nonTransferable) {
    init.push(createInitializeNonTransferableMintInstruction(mint, programId));
  }
  init.push(
    createInitializeMintInstruction(mint, params.decimals, payer, revokeFreeze ? null : payer, programId),
    createInitializeMetadataInstruction({
      programId,
      metadata: mint,
      updateAuthority: payer,
      mint,
      mintAuthority: payer,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadata.uri,
    })
  );

  return { create, init };
}

/** Make the on-chain metadata permanent (runs last, after nothing else needs the authority). */
export const revokeToken2022UpdateAuthority = (mint: PublicKey, payer: PublicKey): TransactionInstruction =>
  createUpdateAuthorityInstruction({
    programId: TOKEN_2022_PROGRAM_ID,
    metadata: mint,
    oldAuthority: payer,
    newAuthority: null,
  });
