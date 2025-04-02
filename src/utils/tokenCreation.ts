
import { Connection, PublicKey } from '@solana/web3.js';
import { createSolanaToken } from './token/createToken';
import { createTokenMetadata } from '@/utils/tokenMetadata';
import { TokenParams } from '@/types/token';

// Re-export for backward compatibility
export { createSolanaToken };

// Upload token metadata to Arweave and create on-chain metadata
export const setupTokenMetadata = async (
  connection: Connection,
  wallet: any,
  tokenParams: {
    name: string;
    symbol: string;
    logo?: string | null;
    description?: string;
    website?: string;
    metadataUri?: string; // Added to accept a pre-uploaded URI
    socials?: {
      twitter?: string;
      telegram?: string;
      discord?: string;
      medium?: string;
    };
  },
  mintAddress: string
) => {
  try {
    console.log('Setting up token metadata for mint:', mintAddress);
    
    // If we already have a metadata URI (uploaded to Pinata), use it directly
    let metadataUri = tokenParams.metadataUri;
    
    // Create on-chain metadata
    console.log('Creating on-chain metadata with URI:', metadataUri);
    try {
      const metadataAddress = await createTokenMetadata(
        connection,
        wallet,
        mintAddress,
        metadataUri || '', // URI should be provided
        tokenParams.name,
        tokenParams.symbol,
        0 // No royalties for fungible tokens
      );
      
      console.log('On-chain metadata created at address:', metadataAddress);
      
      return {
        metadataUri,
        metadataAddress,
      };
    } catch (metadataError) {
      console.error('Error creating on-chain metadata:', metadataError);
      
      // Even if on-chain metadata fails, return the metadata URI
      // so applications can still use it
      return {
        metadataUri,
        metadataAddress: null,
        error: metadataError instanceof Error ? metadataError.message : 'Unknown error'
      };
    }
  } catch (error) {
    console.error('Error in setupTokenMetadata:', error);
    throw error;
  }
};
