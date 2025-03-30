
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { TokenParams } from '@/types/token';
import { createSolanaToken, setupTokenMetadata } from '@/utils/tokenCreation';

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
    
    setIsSubmitting(true);
    setTransactionStatus('pending');
    
    try {
      toast({
        title: "Processing Transaction",
        description: "Creating your token on Solana blockchain (devnet)...",
      });
      
      console.log('Starting token creation process with params:', {
        name: tokenParams.name,
        symbol: tokenParams.symbol,
        supply: tokenParams.supply,
        decimals: tokenParams.decimals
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
      try {
        setMetadataStatus('pending');
        
        toast({
          title: "Creating Token Metadata",
          description: "Uploading token information to make it visible in wallets...",
        });
        
        console.log('Starting metadata setup for mint:', newMintAddress);
        
        // Wait a bit before creating metadata to ensure the token is properly confirmed
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Upload metadata and create on-chain metadata
        const metadataResult = await setupTokenMetadata(
          connection,
          { publicKey },
          tokenParams,
          newMintAddress
        );
        
        console.log('Metadata creation successful:', metadataResult);
        setMetadataStatus('success');
        
        toast({
          title: "Success!",
          description: `Your token ${tokenParams.symbol} has been created with complete metadata`,
        });
      } catch (metadataError) {
        console.error("Metadata creation error:", metadataError);
        setMetadataStatus('error');
        
        // Try again after a longer delay
        try {
          console.log("Retrying metadata creation after delay...");
          await new Promise(resolve => setTimeout(resolve, 10000));
          
          const metadataResult = await setupTokenMetadata(
            connection,
            { publicKey },
            tokenParams,
            newMintAddress
          );
          
          console.log('Metadata creation successful on retry:', metadataResult);
          setMetadataStatus('success');
          
          toast({
            title: "Success!",
            description: `Your token ${tokenParams.symbol} has been created with metadata`,
          });
        } catch (retryError) {
          console.error("Metadata retry failed:", retryError);
          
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
          description: "You don't have enough SOL in your wallet. Get some devnet SOL from a faucet.",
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
