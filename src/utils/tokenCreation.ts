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
    metadataUri?: string;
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
    if (!connection || !wallet || !mintAddress) {
      throw new Error('Missing required parameters for metadata setup');
    }

    console.log('Setting up token metadata for mint:', mintAddress);
    
    // Validate mint address
    try {
      new PublicKey(mintAddress);
    } catch (err) {
      throw new Error('Invalid mint address');
    }
    
    // If we already have a metadata URI, use it directly
    let metadataUri = tokenParams.metadataUri;
    
    // Create on-chain metadata
    console.log('Creating on-chain metadata with URI:', metadataUri);
    try {
      const metadataAddress = await createTokenMetadata(
        connection,
        wallet,
        mintAddress,
        metadataUri || '',
        tokenParams.name,
        tokenParams.symbol,
        0
      );
      
      console.log('On-chain metadata created at address:', metadataAddress);
      
      return {
        metadataUri,
        metadataAddress,
      };
    } catch (metadataError) {
      console.error('Error creating on-chain metadata:', metadataError);
      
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