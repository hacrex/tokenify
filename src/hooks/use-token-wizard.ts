
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { TokenParams } from '@/types/token';

export const useTokenWizard = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnHash, setTxnHash] = useState<string | null>(null);
  const { toast } = useToast();
  
  const [tokenParams, setTokenParams] = useState<TokenParams>({
    name: '',
    symbol: '',
    supply: '1000000000',
    decimals: 9,
    website: '',
    description: '',
    logo: null,
    authorities: {
      freeze: false,
      mint: false,
      update: false,
    },
    socials: {
      twitter: '',
      telegram: '',
      discord: '',
      medium: '',
    },
    creatorInfo: {
      name: 'CoinLauncher',
    },
  });
  
  const updateTokenParams = (params: Partial<TokenParams>) => {
    setTokenParams(prev => ({ ...prev, ...params }));
  };
  
  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };
  
  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };
  
  const handleSubmit = async () => {
    if (!connectedWallet) {
      toast({
        title: "Error",
        description: "Please connect a wallet first",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Simulate token creation
      toast({
        title: "Processing Transaction",
        description: "Creating your token on Solana blockchain...",
      });
      
      // Simulate blockchain transaction time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful transaction
      const mockTxnHash = 'Tx12345' + Math.random().toString(36).substring(2, 10);
      setTxnHash(mockTxnHash);
      setCurrentStep(currentStep + 1);
      
      toast({
        title: "Success!",
        description: "Your token has been created successfully",
      });
    } catch (error) {
      toast({
        title: "Transaction Failed",
        description: "There was an error creating your token. Please try again.",
        variant: "destructive",
      });
      console.error("Token creation error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    currentStep,
    connectedWallet,
    isSubmitting,
    txnHash,
    tokenParams,
    setConnectedWallet,
    updateTokenParams,
    handleNext,
    handleBack,
    handleSubmit,
  };
};
