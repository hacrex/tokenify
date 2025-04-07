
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
