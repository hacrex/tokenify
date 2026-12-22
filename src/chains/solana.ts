import { PublicKey } from '@solana/web3.js';
import { getExplorerUrl } from '@/utils/network';
import type { ChainAdapter } from './types';

export const solanaChain: ChainAdapter = {
  key: 'solana',
  family: 'solana',
  name: 'Solana',
  nativeSymbol: 'SOL',
  isValidAddress: (address) => {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  },
  addressUrl: (address) => getExplorerUrl('address', address),
  txUrl: (hash) => getExplorerUrl('tx', hash),
};
