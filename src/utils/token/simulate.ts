import { Connection, PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js';

export interface SimulationResult {
  /** false when the RPC could not simulate (we then let the wallet's own preflight decide) */
  simulated: boolean;
  unitsConsumed: number | null;
}

/**
 * Turn a failed simulation into a sentence a creator can act on.
 */
export function describeSimulationFailure(err: unknown, logs: string[] | null): string {
  const raw = typeof err === 'string' ? err : JSON.stringify(err);
  const logText = (logs ?? []).join('\n').toLowerCase();

  if (raw === 'AccountNotFound') {
    return 'Your wallet has no SOL on this network. Add SOL and try again.';
  }
  if (
    raw === 'InsufficientFundsForFee' ||
    raw.includes('InsufficientFundsForRent') ||
    logText.includes('insufficient lamports') ||
    logText.includes('insufficient funds')
  ) {
    return 'Not enough SOL in your wallet to cover this token, the fees and account rent.';
  }
  if (raw === 'BlockhashNotFound') {
    return 'The network did not recognise the transaction yet. Please try again.';
  }
  const lastLog = (logs ?? []).filter((line) => line.includes('failed') || line.includes('Error')).pop();
  return `The transaction would fail on-chain (${raw}). ${lastLog ?? ''}`.trim();
}

/**
 * Dry-run the transaction BEFORE the wallet pops up. If it would fail we stop here, so the
 * user never signs something that is going to be rejected. Signatures are not checked and the
 * blockhash is replaced by the node, so the transaction does not need to be signed yet.
 */
export async function simulateBeforeSigning(
  connection: Connection,
  transaction: Transaction,
  feePayer: PublicKey
): Promise<SimulationResult> {
  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const message = new Transaction({ feePayer, recentBlockhash: blockhash })
    .add(...transaction.instructions)
    .compileMessage();

  let response;
  try {
    response = await connection.simulateTransaction(new VersionedTransaction(message), {
      sigVerify: false,
      replaceRecentBlockhash: true,
      commitment: 'confirmed',
    });
  } catch (rpcError) {
    // The RPC could not run the simulation (rate limit, unsupported). Do not block the user;
    // the wallet and the network still run their own preflight check.
    console.warn('Simulation unavailable, continuing without it:', rpcError);
    return { simulated: false, unitsConsumed: null };
  }

  const { err, logs, unitsConsumed } = response.value;
  if (err) {
    throw new Error(describeSimulationFailure(err, logs));
  }
  return { simulated: true, unitsConsumed: unitsConsumed ?? null };
}
