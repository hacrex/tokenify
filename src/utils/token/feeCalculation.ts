
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { TokenParams } from '@/types/token';

// The official fee receiving wallet for token creation
export const FEE_RECEIVER = new PublicKey('nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3');

// Calculate fee based on authority revocations
export function calculateFee(tokenParams: TokenParams): number {
  let totalFee = 0;
  
  if (tokenParams.authorities?.freeze === false) totalFee += 0.1;
  if (tokenParams.authorities?.mint === false) totalFee += 0.1;
  if (tokenParams.authorities?.update === false) totalFee += 0.1;
  
  return totalFee;
}

// Create fee transfer instruction if any authorities are revoked
export function createFeeInstruction(
  publicKey: PublicKey,
  totalFee: number
) {
  if (totalFee <= 0) return null;

  const feeInLamports = Math.round(totalFee * 1_000_000_000); // Convert SOL to lamports and ensure integer
  console.log(`Adding fee transfer of ${totalFee} SOL (${feeInLamports} lamports) to ${FEE_RECEIVER.toString()}`);
  
  return SystemProgram.transfer({
    fromPubkey: publicKey,
    toPubkey: FEE_RECEIVER,
    lamports: feeInLamports,
  });
}
