/** Small shared shape for the chains the app can create tokens on. */
export type ChainFamily = 'solana' | 'evm';

export interface ChainAdapter {
  /** Stable key used in URLs and storage, for example "solana" or "base". */
  key: string;
  family: ChainFamily;
  name: string;
  nativeSymbol: string;
  isValidAddress(address: string): boolean;
  addressUrl(address: string): string;
  txUrl(hash: string): string;
}
