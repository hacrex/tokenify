
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { TokenParams } from '@/types/token';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { createToken } from '@/utils/token-creation';

export const useTokenWizard = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnHash, setTxnHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  
  // Initial token parameters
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
  
  // Update token parameters
  const updateTokenParams = (params: Partial<TokenParams>) => {
    setTokenParams(prev => ({ ...prev, ...params }));
  };
  
  // Navigation handlers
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
  
  // Submit handler - creates the token
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      await createToken(
        connection,
        publicKey,
        sendTransaction,
        tokenParams,
        toast,
        setMintAddress,
        setTxnHash,
        setCurrentStep,
        currentStep
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return {
    currentStep,
    connectedWallet,
    isSubmitting,
    txnHash,
    mintAddress,
    tokenParams,
    setConnectedWallet,
    updateTokenParams,
    handleNext,
    handleBack,
    handleSubmit,
  };
};
