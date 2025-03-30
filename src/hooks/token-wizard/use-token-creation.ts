
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { TokenParams } from '@/types/token';
import { createToken, canCreateToken, getRemainingTokenCreations } from '@/services/tokenService';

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
    
    // Check if user can create more tokens with their current plan
    if (!canCreateToken()) {
      toast({
        title: "Plan Limit Reached",
        description: `You've reached your token creation limit. You have ${getRemainingTokenCreations()} tokens remaining this month.`,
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
      
      // Use the token service to create the token
      const result = await createToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams
      );
      
      if (!result.success) {
        throw new Error(result.error || "Unknown error occurred");
      }
      
      console.log('Token created successfully!', {
        mintAddress: result.mintAddress,
        txHash: result.txHash
      });
      
      setMintAddress(result.mintAddress || null);
      setTxnHash(result.txHash || null);
      setTransactionStatus('success');
      setMetadataStatus('success');
      
      toast({
        title: "Token Created",
        description: `Your token ${tokenParams.symbol} has been created on Solana with complete metadata.`,
      });
      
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
    remainingTokens: getRemainingTokenCreations(),
  };
};
