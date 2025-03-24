
import { useState } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { useToast } from './use-toast';
import { createSolanaToken, setupTokenMetadata } from '@/utils/tokenCreation';

// Initialize an empty process immediately before imports if needed
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  console.log('Setting empty process in useTokenCreation (before imports)');
  window.process = window.process || { env: {} } as any;
}

// Critical: Import the Buffer polyfill directly
import { Buffer } from 'buffer';
import process from 'process';

// Initialize Buffer globally immediately when this file is imported
if (typeof window !== 'undefined') {
  console.log('Setting Buffer and process on window from useTokenCreation');
  window.Buffer = window.Buffer || Buffer;
  window.process = window.process || process;
  window.global = window.global || window;
}

// Ensure our custom util with fixed inherits is available
if (typeof window !== 'undefined' && window.customUtil) {
  console.log('Ensuring customUtil is used from useTokenCreation');
  // We might need to patch some library internals here
}

export const useTokenCreation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const { toast } = useToast();

  // Double-check Buffer and process are available
  if (typeof window !== 'undefined') {
    if (!window.Buffer) {
      console.warn('Buffer not available in useTokenCreation - setting it');
      window.Buffer = Buffer;
    }
    if (!window.process) {
      console.warn('Process not available in useTokenCreation - setting it');
      window.process = process;
    }
    window.global = window.global || window;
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
      
      // Verify Buffer before token creation
      if (typeof window !== 'undefined' && !window.Buffer) {
        console.warn('Buffer not available during token creation - setting it');
        window.Buffer = Buffer;
        window.global = window;
      }

      console.log('Buffer status before token creation:', Boolean(window.Buffer));

      // Create the token on Solana
      const { mintAddress: newMintAddress, txHash: newTxHash } = await createSolanaToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams
      );
      
      setTxHash(newTxHash);
      setMintAddress(newMintAddress);
      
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
