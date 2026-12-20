
import { Connection, PublicKey, Keypair, Transaction, SystemProgram } from '@solana/web3.js';
import {
  AuthorityType,
  createInitializeMintInstruction,
  createSetAuthorityInstruction,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
} from '@solana/spl-token';
import type { SendTransactionOptions } from '@solana/wallet-adapter-base';
import { TokenParams } from '@/types/token';
import { getTokenMetadataInstructions } from './metadataInstructions';
import { getFeeBreakdown, createFeeInstruction, isRevoked } from './feeCalculation';
import { toRawAmount } from './amounts';
import { validateTokenParams } from '@/lib/validation';
import { simulateBeforeSigning } from './simulate';
import { buildToken2022MintInstructions, isToken2022, revokeToken2022UpdateAuthority } from './token2022';
import { computeBudgetInstructions, computeUnitLimitFromSimulation } from './priorityFee';
import { assertExpectedCluster } from '@/utils/network';

export type SendTransactionFn = (
  transaction: Transaction,
  connection: Connection,
  options?: SendTransactionOptions
) => Promise<string>;

export interface CreateTokenResult {
  mintAddress: string;
  txHash: string;
}

/**
 * Create a Solana token in ONE transaction (one wallet approval):
 *   create mint account -> fee transfer -> initialize mint -> token account -> mint supply
 *   -> metadata -> revoke mint authority (if chosen)
 *
 * Everything is atomic: if any instruction fails nothing is created and no fee is taken.
 * The metadata instruction must stay BEFORE the mint-authority revoke, because creating
 * metadata requires the mint authority's signature.
 */
export const createSolanaToken = async (
  connection: Connection,
  publicKey: PublicKey,
  sendTransaction: SendTransactionFn,
  tokenParams: TokenParams
): Promise<CreateTokenResult> => {
  // 1. Validate everything before the user is asked to sign anything
  const { valid, errors } = validateTokenParams(tokenParams);
  if (!valid) {
    throw new Error(Object.values(errors)[0] || 'Invalid token parameters.');
  }
  const decimals = tokenParams.decimals;
  const rawSupply = toRawAmount(tokenParams.supply, decimals);

  // 2. Make sure the RPC is really the cluster the app says it is
  await assertExpectedCluster(connection);

  const mintKeypair = Keypair.generate();
  const lamports = await getMinimumBalanceForRentExemptMint(connection);
  const authorities = tokenParams.authorities;
  const revokeMint = isRevoked(authorities, 'mint');
  const revokeFreeze = isRevoked(authorities, 'freeze');
  const revokeUpdate = isRevoked(authorities, 'update');

  const is2022 = isToken2022(tokenParams);
  const programId = is2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
  const fees = getFeeBreakdown(authorities);
  const feeInstruction = createFeeInstruction(publicKey, fees.totalSol);

  const tx = new Transaction();

  if (is2022) {
    // Token-2022: extensions and on-chain metadata live in the mint itself (no Metaplex account)
    const { create, init } = await buildToken2022MintInstructions({
      connection,
      payer: publicKey,
      mint: mintKeypair.publicKey,
      params: tokenParams,
      revokeFreeze,
      revokeUpdate,
    });
    tx.add(create);
    if (feeInstruction) tx.add(feeInstruction);
    tx.add(...init);
  } else {
    tx.add(
      SystemProgram.createAccount({
        fromPubkey: publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_PROGRAM_ID,
      })
    );

    // Platform fee (only when the creator revokes authorities). Same transaction, so it is
    // refunded automatically if anything below fails.
    if (feeInstruction) tx.add(feeInstruction);

    // Freeze authority is revoked by never setting it. Mint authority starts as the creator so
    // we can mint the supply and create metadata, and is revoked at the end if requested.
    tx.add(
      createInitializeMintInstruction(
        mintKeypair.publicKey,
        decimals,
        publicKey,
        revokeFreeze ? null : publicKey,
        TOKEN_PROGRAM_ID
      )
    );
  }

  const associatedTokenAccount = await getAssociatedTokenAddress(
    mintKeypair.publicKey,
    publicKey,
    false,
    programId
  );
  tx.add(
    createAssociatedTokenAccountInstruction(
      publicKey,
      associatedTokenAccount,
      publicKey,
      mintKeypair.publicKey,
      programId
    ),
    createMintToInstruction(
      mintKeypair.publicKey,
      associatedTokenAccount,
      publicKey,
      rawSupply,
      [],
      programId
    )
  );

  // Classic tokens: Metaplex metadata is required. If it cannot be built, stop before the user
  // pays for a nameless token. (Token-2022 metadata was already added above.)
  if (!is2022) {
    getTokenMetadataInstructions(mintKeypair.publicKey, publicKey, tokenParams, !revokeUpdate).forEach(
      (instruction) => tx.add(instruction)
    );
  }

  // Permanently remove the ability to mint more supply. Must come last (see note above).
  if (revokeMint) {
    tx.add(
      createSetAuthorityInstruction(
        mintKeypair.publicKey,
        publicKey,
        AuthorityType.MintTokens,
        null,
        [],
        programId
      )
    );
  }

  // Token-2022: make the on-chain metadata permanent if the creator chose to revoke it
  if (is2022 && revokeUpdate) {
    tx.add(revokeToken2022UpdateAuthority(mintKeypair.publicKey, publicKey));
  }

  // 3. Dry-run first. If the transaction would fail, stop before the wallet pops up.
  const simulation = await simulateBeforeSigning(connection, tx, publicKey);

  // 4. Optional priority fee. Compute budget instructions must come first in the transaction.
  const budgetInstructions = computeBudgetInstructions(
    tokenParams.priorityFee,
    computeUnitLimitFromSimulation(simulation.unitsConsumed ?? 200_000)
  );
  if (budgetInstructions.length > 0) {
    tx.instructions = [...budgetInstructions, ...tx.instructions];
  }

  return sendTokenTransaction(connection, tx, mintKeypair, sendTransaction);
};

async function sendTokenTransaction(
  connection: Connection,
  transaction: Transaction,
  mintKeypair: Keypair,
  sendTransaction: SendTransactionFn
): Promise<CreateTokenResult> {
  // Fresh blockhash right before sending
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;

  const signature = await sendTransaction(transaction, connection, {
    signers: [mintKeypair],
    preflightCommitment: 'confirmed',
    skipPreflight: false,
  });

  // Wait for confirmation. A confirmed transaction that carries an error means the token was
  // NOT created, so that must surface as a failure (never as success).
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );
      if (confirmation.value.err) {
        throw new Error(`Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`);
      }
      return { mintAddress: mintKeypair.publicKey.toBase58(), txHash: signature };
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Transaction failed on-chain')) throw err;
      lastError = err;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  // Confirmation polling timed out. Check the chain directly before giving up.
  const account = await connection.getAccountInfo(mintKeypair.publicKey, 'confirmed');
  if (account && account.data.length > 0) {
    return { mintAddress: mintKeypair.publicKey.toBase58(), txHash: signature };
  }

  throw new Error(
    `Could not confirm the transaction (signature ${signature}). Check it on the explorer before retrying. ${
      lastError instanceof Error ? lastError.message : ''
    }`
  );
}
