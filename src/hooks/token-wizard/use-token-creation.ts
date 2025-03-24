
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { SystemProgram } from '@solana/web3.js';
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
      
      // Create the token
      const { mintAddress: newMintAddress, txHash } = await createSolanaToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams
      );
      
      setMintAddress(newMintAddress);
      setTxnHash(txHash);
      setTransactionStatus('success');
      
      console.log('Token created successfully!', {
        mintAddress: newMintAddress,
        name: tokenParams.name,
        symbol: tokenParams.symbol
      });
      
      // After token is created, add metadata
      try {
        setMetadataStatus('pending');
        
        toast({
          title: "Creating Token Metadata",
          description: "Uploading token information to make it visible in wallets...",
        });
        
        // Upload metadata and create on-chain metadata
        await setupTokenMetadata(
          connection,
          { publicKey },
          tokenParams,
          newMintAddress
        );
        
        setMetadataStatus('success');
        
        console.log('Token metadata created successfully');
        
        toast({
          title: "Success!",
          description: `Your token ${tokenParams.symbol} has been created with complete metadata`,
        });
      } catch (metadataError) {
        console.error("Metadata creation error:", metadataError);
        setMetadataStatus('error');
        
        toast({
          title: "Metadata Warning",
          description: "Token was created, but there was an issue with metadata. It may not display correctly in some wallets.",
          variant: "destructive",
        });
      }
      
    } catch (error) {
      console.error("Token creation error:", error);
      setTransactionStatus('error');
      
      toast({
        title: "Transaction Failed",
        description: "There was an error creating your token. Please make sure you have enough SOL in your wallet on devnet.",
        variant: "destructive",
      });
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
