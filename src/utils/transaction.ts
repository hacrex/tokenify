
import { Connection, Transaction } from '@solana/web3.js';
import { getRpcUrl, getNetworkDisplayName } from './network';

/**
 * Utility functions for Solana transactions
 */

export const getOptimalRpcEndpoint = (): string => {
  return getRpcUrl();
};

export const getNetworkLabel = (): string => {
  return getNetworkDisplayName();
};

/**
 * Confirms a transaction with retries and proper error handling
 */
export const confirmTransaction = async (
  connection: Connection,
  signature: string,
  blockhash: string,
  lastValidBlockHeight: number
): Promise<boolean> => {
  let retries = 5;
  let confirmed = false;
  
  while (retries > 0 && !confirmed) {
    try {
      const confirmation = await connection.confirmTransaction({
        signature,
        blockhash,
        lastValidBlockHeight
      }, 'confirmed');
      
      if (confirmation.value.err) {
        console.warn('Transaction confirmed but has errors:', confirmation.value.err);
      } else {
        confirmed = true;
        console.log('Transaction confirmed successfully!');
      }
      break;
    } catch (err) {
      console.warn(`Confirmation attempt failed, retries left: ${retries}`, err);
      retries--;
      
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  
  return confirmed;
};

/**
 * Prepares a transaction with optimal settings for the current network
 */
export const prepareTransaction = async (
  connection: Connection,
  transaction: Transaction
): Promise<Transaction> => {
  // Get a fresh blockhash
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  
  return transaction;
};
