
import { useState } from 'react';
import { TokenParams } from '@/types/token';
import { useTokenNavigation } from './token-wizard/use-token-navigation';
import { useTokenCreation } from './token-wizard/use-token-creation';
import { initialTokenState } from './token-wizard/types';

export const useTokenWizard = () => {
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [tokenParams, setTokenParams] = useState<TokenParams>(initialTokenState.tokenParams);
  
  const {
    currentStep,
    handleNext,
    handleBack,
  } = useTokenNavigation();
  
  const {
    isSubmitting,
    txnHash,
    mintAddress,
    transactionStatus,
    metadataStatus,
    handleSubmit,
  } = useTokenCreation();
  
  const updateTokenParams = (params: Partial<TokenParams>) => {
    setTokenParams(prev => ({ ...prev, ...params }));
  };
  
  const handleTokenSubmit = () => {
    handleSubmit(tokenParams);
    handleNext();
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
    handleSubmit: handleTokenSubmit,
  };
};
