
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
        variant: "destructive",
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
        description: `Creating your token on Solana blockchain (devnet)${fee > 0.001 ? ` with ${fee.toFixed(3)} SOL fee` : ''}...`,
      });
      
      console.log('Starting token creation process with params:', {
        name: tokenParams.name,
        symbol: tokenParams.symbol,
        supply: tokenParams.supply,
        decimals: tokenParams.decimals,
        authorities: tokenParams.authorities
      });
      
      // Create the token with proper error handling
      const { mintAddress: newMintAddress, txHash } = await createSolanaToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams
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
        description: `Your token ${tokenParams.symbol} has been created on Solana.`,
      });
      
      // After token is created, always add metadata for better wallet display
      if (tokenParams.name) {
        try {
          setMetadataStatus('pending');
          
          toast({
            title: "Creating Token Metadata",
            description: "Setting up token information to make it visible in wallets...",
          });
          
          console.log('Starting metadata setup for mint:', newMintAddress);
          
          // Wait a bit before creating metadata to ensure the token is properly confirmed
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // First upload metadata to Pinata IPFS directly
          const metadataUri = await prepareAndUploadMetadata(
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
          
          // Now create on-chain metadata with the Pinata URI
          const metadataResult = await setupTokenMetadata(
            connection,
            { 
              publicKey, 
              sendTransaction,
              // Only pass update authority if enabled
              updateAuthority: tokenParams.authorities?.update ? publicKey : null 
            },
            {
              ...tokenParams,
              metadataUri // Pass the already uploaded URI
            },
            newMintAddress
          );
          
          console.log('Metadata setup result:', metadataResult);
          
          if (metadataResult.metadataAddress) {
            setMetadataStatus('success');
            
            toast({
              title: "Success!",
              description: `Your token ${tokenParams.symbol} has been created with complete metadata`,
            });
          } else {
            // We still have the URI, but no on-chain record
            setMetadataStatus('error');
            
            toast({
              title: "Partial Metadata Success",
              description: "Token was created, but metadata may not display correctly in some wallets. The token will still function correctly.",
              variant: "destructive",
            });
          }
        } catch (metadataError) {
          console.error("Metadata creation error:", metadataError);
          setMetadataStatus('error');
          
          toast({
            title: "Metadata Warning",
            description: "Token was created, but there was an issue with metadata. It may not display correctly in some wallets.",
            variant: "destructive",
          });
        }
      }
      
    } catch (error) {
      console.error("Token creation error:", error);
      setTransactionStatus('error');
      
      // Check if it's a transaction expiration error
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      if (errorMessage.includes('expired') || errorMessage.includes('block height exceeded')) {
        toast({
          title: "Transaction Expired",
          description: "The transaction took too long to confirm. Please try again and ensure your wallet is responsive.",
          variant: "destructive",
        });
      } else if (errorMessage.includes('insufficient funds')) {
        toast({
          title: "Insufficient Funds",
          description: `You don't have enough SOL in your wallet. You need at least ${fee.toFixed(3)} SOL for this transaction.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Transaction Failed",
          description: "There was an error creating your token. Please try again.",
          variant: "destructive",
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
