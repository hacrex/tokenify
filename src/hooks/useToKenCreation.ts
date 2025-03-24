
import { useState } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { useToast } from './use-toast';
import { createSolanaToken, setupTokenMetadata } from '@/utils/tokenCreation';

// Critical: Import the Buffer polyfill directly from both buffer and our polyfills
import { Buffer } from 'buffer';
import '../polyfills'; // Ensure polyfills are loaded

// Initialize Buffer globally immediately when this file is imported
if (typeof window !== 'undefined') {
  console.log('Setting Buffer on window from useTokenCreation - First line');
  window.Buffer = Buffer;
  window.global = window;
  
  // Log to verify success
  console.log('Buffer status after initialization in useTokenCreation:', {
    bufferExists: Boolean(window.Buffer),
    globalExists: Boolean(window.global)
  });
}

export const useTokenCreation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const { toast } = useToast();

  // Ensure Buffer is available globally during hook initialization
  if (typeof window !== 'undefined' && !window.Buffer) {
    console.log('Setting Buffer on window from useTokenCreation - hook initialization');
    window.Buffer = Buffer;
    window.global = window;
  }

  const createToken = async (
    connection: Connection,
    publicKey: PublicKey,
    sendTransaction: any,
    tokenParams: {
      name: string;
      symbol: string;
      supply: string;
      decimals: number;
      authorities?: {
        freeze?: boolean;
        mint?: boolean;
      };
      description?: string;
      logo?: string | null;
      website?: string;
      socials?: {
        twitter?: string;
        telegram?: string;
        discord?: string;
        medium?: string;
      };
    }
  ) => {
    try {
      setLoading(true);
      setError(null);
      
      // Double-check Buffer is available right before token creation
      if (typeof window !== 'undefined' && !window.Buffer) {
        console.log('Re-setting Buffer on window during token creation');
        window.Buffer = Buffer;
        window.global = window;
      }

      console.log('Buffer status before token creation:', {
        bufferExists: typeof window !== 'undefined' ? Boolean(window.Buffer) : false,
        globalExists: typeof window !== 'undefined' ? Boolean(window.global) : false
      });

      // Create the token on Solana
      const { mintAddress: newMintAddress, txHash: newTxHash } = await createSolanaToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams
      );
      
      setTxHash(newTxHash);
      setMintAddress(newMintAddress);
      
      // Triple check Buffer before metadata setup
      if (typeof window !== 'undefined' && !window.Buffer) {
        console.log('Re-setting Buffer before metadata setup');
        window.Buffer = Buffer;
        window.global = window;
      }
      
      // Setup token metadata if available
      if (tokenParams.description || tokenParams.logo || tokenParams.website || tokenParams.socials) {
        await setupTokenMetadata(
          connection,
          { publicKey },
          tokenParams,
          newMintAddress
        );
      }
      
      toast({
        title: "Token Created Successfully",
        description: `Your token ${tokenParams.name} (${tokenParams.symbol}) has been created.`,
      });
      
      return {
        success: true,
        mintAddress: newMintAddress,
        txHash: newTxHash
      };
    } catch (err) {
      console.error('Error creating token:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error creating token';
      setError(errorMessage);
      
      toast({
        title: "Token Creation Failed",
        description: errorMessage,
        variant: "destructive"
      });
      
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    createToken,
    loading,
    error,
    txHash,
    mintAddress
  };
};

export default useTokenCreation;
