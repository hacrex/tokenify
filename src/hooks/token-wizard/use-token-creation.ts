
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { TokenParams } from '@/types/token';
import { createSolanaToken, setupTokenMetadata } from '@/utils/tokenCreation';
import { prepareAndUploadMetadata } from '@/utils/storage';

export const useTokenCreation = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnHash, setTxnHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<'pending' | 'success' | 'error' | null>(null);
  const [metadataStatus, setMetadataStatus] = useState<'pending' | 'success' | 'error' | null>(null);
  
  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  
  const handleSubmit = async (tokenParams: TokenParams) => {
    if (!publicKey) {
      toast({
        title: "Error",
        description: "Please connect a wallet first",
        variant: "destructive"
      });
      return;
    }
    
    // Always ensure decimals is within the valid range (0-9)
    const adjustedParams = {
      ...tokenParams,
      decimals: Math.min(Math.max(tokenParams.decimals || 0, 0), 9)
    };
    
    // Skip validation warning if it's already fixed
    if (adjustedParams.decimals !== tokenParams.decimals) {
      toast({
        title: "Invalid Decimals",
        description: "Token decimals must be between 0 and 9",
        variant: "destructive"
      });
      return;
    }
    
    // Calculate fees based on authority removals
    let fee = 0.001; // Base fee
    if (!tokenParams.authorities?.freeze) fee += 0.1;
    if (!tokenParams.authorities?.mint) fee += 0.1;
    if (!tokenParams.authorities?.update) fee += 0.1;
    
    setIsSubmitting(true);
    setTransactionStatus('pending');
    
    try {
      toast({
        title: "Processing Transaction",
        description: `Creating your token on Solana blockchain${fee > 0.001 ? ` with ${fee.toFixed(3)} SOL fee` : ''}`
      });
      
      console.log('Starting token creation process with params:', {
        name: tokenParams.name,
        symbol: tokenParams.symbol,
        supply: tokenParams.supply,
        decimals: tokenParams.decimals,
        authorities: tokenParams.authorities
      });
      
      // First upload metadata to Pinata IPFS if needed
      let metadataUri = '';
      if (tokenParams.name && (tokenParams.description || tokenParams.logo || tokenParams.website || tokenParams.socials)) {
        try {
          setMetadataStatus('pending');
          metadataUri = await prepareAndUploadMetadata(
            tokenParams.name,
            tokenParams.symbol,
            tokenParams.description || '',
            tokenParams.logo,
            {
              website: tokenParams.website,
              twitter: tokenParams.socials?.twitter,
              telegram: tokenParams.socials?.telegram,
              discord: tokenParams.socials?.discord,
              medium: tokenParams.socials?.medium
            }
          );
          console.log('Metadata uploaded to Pinata with URI:', metadataUri);
          setMetadataStatus('success');
        } catch (error) {
          console.warn('Error uploading metadata, will continue without it:', error);
          setMetadataStatus('error');
        }
      }
      
      // Create the token with proper error handling and include the metadata URI
      const { mintAddress: newMintAddress, txHash } = await createSolanaToken(
        connection,
        publicKey,
        sendTransaction,
        {
          ...adjustedParams,
          metadataUri  // Pass the already uploaded URI
        }
      );
      
      console.log('Token created successfully!', {
        mintAddress: newMintAddress,
        txHash: txHash
      });
      
      setMintAddress(newMintAddress);
      setTxnHash(txHash);
      setTransactionStatus('success');
      
      toast({
        title: "Token Created",
        description: `Your token ${tokenParams.symbol} has been created on Solana.`
      });
      
    } catch (error) {
      console.error("Token creation error:", error);
      setTransactionStatus('error');
      
      // Check if it's a transaction expiration error
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      if (errorMessage.includes('expired') || errorMessage.includes('block height exceeded')) {
        toast({
          title: "Transaction Expired",
          description: "The transaction took too long to confirm. Please try again and ensure your wallet is responsive.",
          variant: "destructive"
        });
      } else if (errorMessage.includes('insufficient funds')) {
        toast({
          title: "Insufficient Funds",
          description: `You don't have enough SOL in your wallet. You need at least ${fee.toFixed(3)} SOL for this transaction.`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Transaction Failed",
          description: `There was an error creating your token: ${errorMessage.substring(0, 100)}...`,
          variant: "destructive"
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    txnHash,
    mintAddress,
    transactionStatus,
    metadataStatus,
    handleSubmit,
  };
};
