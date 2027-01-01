
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import {
  AuthorityType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createSetAuthorityInstruction,
  getMetadataPointerState,
  getMint,
  getTokenMetadata,
} from '@solana/spl-token';
import { createUpdateAuthorityInstruction } from '@solana/spl-token-metadata';
import { Metadata, createUpdateMetadataAccountV2Instruction } from '@metaplex-foundation/mpl-token-metadata';
import type { SendTransactionFn } from './createToken';
import { AuthorityKey, createFeeInstruction, getFeeBreakdown } from './feeCalculation';
import { metadataPda } from './inspectToken';
import { assertExpectedCluster } from '@/utils/network';

/**
 * Permanently revoke authorities on a token you already created. Same flat fee as at creation
 * (0.15 SOL, however many you select), charged inside the same transaction so it is atomic: if anything fails you
 * are not charged and nothing changes.
 *
 *   mint   -> no one can ever mint more supply
 *   freeze -> no one can ever freeze holder accounts
 *   update -> metadata (name, symbol, image) becomes permanently immutable
 */
export async function revokeAuthorities(
  connection: Connection,
  wallet: PublicKey,
  sendTransaction: SendTransactionFn,
  mintAddress: string,
  which: AuthorityKey[]
): Promise<string> {
  if (which.length === 0) throw new Error('Select at least one authority to revoke.');
  await assertExpectedCluster(connection);

  const mintKey = new PublicKey(mintAddress);
  const info = await connection.getAccountInfo(mintKey, 'confirmed');
  if (!info) throw new Error('Token not found on this network.');
  const programId = info.owner.equals(TOKEN_2022_PROGRAM_ID) ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
  const mint = await getMint(connection, mintKey, 'confirmed', programId);

  const tx = new Transaction();

  // Fee first. Only the authorities actually selected are charged.
  const authorities = {
    mint: !which.includes('mint'),
    freeze: !which.includes('freeze'),
    update: !which.includes('update'),
  };
  const fee = createFeeInstruction(wallet, getFeeBreakdown(authorities).totalSol);
  if (fee) tx.add(fee);

  if (which.includes('mint')) {
    if (!mint.mintAuthority?.equals(wallet)) throw new Error('Your wallet is not this token\'s mint authority.');
    tx.add(createSetAuthorityInstruction(mintKey, wallet, AuthorityType.MintTokens, null, [], programId));
  }

  if (which.includes('freeze')) {
    if (!mint.freezeAuthority?.equals(wallet)) throw new Error('Your wallet is not this token\'s freeze authority.');
    tx.add(createSetAuthorityInstruction(mintKey, wallet, AuthorityType.FreezeAccount, null, [], programId));
  }

  if (which.includes('update') && programId.equals(TOKEN_2022_PROGRAM_ID)) {
    // Token-2022 native metadata: remove the metadata update authority, and the pointer
    // authority too so the metadata cannot be re-pointed elsewhere.
    const native = await getTokenMetadata(connection, mintKey, 'confirmed', programId);
    if (!native?.updateAuthority) throw new Error('This token\'s metadata is already immutable.');
    if (!native.updateAuthority.equals(wallet)) throw new Error('Your wallet is not this token\'s update authority.');
    tx.add(
      createUpdateAuthorityInstruction({ programId, metadata: mintKey, oldAuthority: wallet, newAuthority: null })
    );
    const pointer = getMetadataPointerState(mint);
    if (pointer?.authority?.equals(wallet)) {
      tx.add(createSetAuthorityInstruction(mintKey, wallet, AuthorityType.MetadataPointer, null, [], programId));
    }
  } else if (which.includes('update')) {
    const pda = metadataPda(mintKey);
    const meta = await Metadata.fromAccountAddress(connection, pda, 'confirmed');
    if (!meta.updateAuthority.equals(wallet)) throw new Error('Your wallet is not this token\'s update authority.');
    if (!meta.isMutable) throw new Error('This token\'s metadata is already immutable.');
    tx.add(
      createUpdateMetadataAccountV2Instruction(
        { metadata: pda, updateAuthority: wallet },
        {
          updateMetadataAccountArgsV2: {
            data: null,
            updateAuthority: null,
            primarySaleHappened: null,
            isMutable: false,
          },
        }
      )
    );
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = wallet;

  const signature = await sendTransaction(tx, connection, { preflightCommitment: 'confirmed' });
  const confirmation = await connection.confirmTransaction(
    { signature, blockhash, lastValidBlockHeight },
    'confirmed'
  );
  if (confirmation.value.err) {
    throw new Error(`Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`);
  }
  return signature;
}
