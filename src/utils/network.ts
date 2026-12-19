
/**
 * Network utility functions for Solana
 */

// Get the current Solana network from environment variables
export const getNetworkFromEnv = (): 'mainnet' | 'devnet' => {
  const network = import.meta.env.VITE_SOLANA_NETWORK?.toLowerCase();
  return network === 'devnet' ? 'devnet' : 'mainnet';
};

// Get the appropriate explorer URL based on the current network
export const getExplorerUrl = (
  type: 'tx' | 'address', 
  hash: string
): string => {
  const network = getNetworkFromEnv();
  const baseUrl = 'https://explorer.solana.com';
  
  // For mainnet, no need to add cluster parameter
  if (network === 'mainnet') {
    return `${baseUrl}/${type}/${hash}`;
  }
  
  // For devnet, add the cluster parameter
  return `${baseUrl}/${type}/${hash}?cluster=devnet`;
};

// Get the RPC URL for the current network
export const getRpcUrl = (): string => {
  const network = getNetworkFromEnv();
  
  if (network === 'devnet') {
    return import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
  }
  
  return import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
};

// Get network display name
export const getNetworkDisplayName = (): string => {
  const network = getNetworkFromEnv();
  return network === 'devnet' ? 'Devnet' : 'Mainnet';
};

export const isMainnet = (): boolean => {
  return getNetworkFromEnv() === 'mainnet';
};

// Genesis hashes identify a Solana cluster regardless of which RPC URL is configured
const GENESIS_HASHES: Record<'mainnet' | 'devnet', string> = {
  mainnet: '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',
  devnet: 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',
};

/**
 * Throws if the connected RPC is not the cluster the app says it is using.
 * Prevents creating a token on one cluster while the UI and explorer links show another.
 */
export const assertExpectedCluster = async (connection: {
  getGenesisHash: () => Promise<string>;
}): Promise<void> => {
  const expected = getNetworkFromEnv();
  const actual = await connection.getGenesisHash();
  if (actual !== GENESIS_HASHES[expected]) {
    throw new Error(
      `Network mismatch: the app is configured for ${getNetworkDisplayName()} but the RPC endpoint is on a different cluster. Check VITE_SOLANA_NETWORK and VITE_SOLANA_RPC_URL.`
    );
  }
};
