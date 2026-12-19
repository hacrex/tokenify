
import { useState } from 'react';
import { TokenParams } from '@/types/token';
import { useTokenNavigation } from './token-wizard/use-token-navigation';
import { useTokenCreation } from './token-wizard/use-token-creation';
import { initialTokenState } from './token-wizard/types';

export const useTokenWizard = () => {
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [tokenParams, setTokenParams] = useState<TokenParams>(initialTokenState.tokenParams);

  const { currentStep, handleNext, handleBack } = useTokenNavigation();

  const {
    isSubmitting,
    txnHash,
    mintAddress,
    transactionStatus,
    metadataStatus,
    errorMessage,
    handleSubmit,
    reset,
  } = useTokenCreation();

  const updateTokenParams = (params: Partial<TokenParams>) => {
    setTokenParams((prev) => ({ ...prev, ...params }));
  };

  // Move to the confirmation screen (which shows pending / success / error) and start the
  // transaction. The confirmation screen reads transactionStatus, so it never claims success
  // before the chain confirms.
  const handleTokenSubmit = () => {
    if (isSubmitting) return;
    handleNext();
    void handleSubmit(tokenParams);
  };

  // After a failure: clear state and return to the review step so the user can fix and retry
  const handleRetry = () => {
    reset();
    handleBack();
  };

  return {
    currentStep,
    connectedWallet,
    isSubmitting,
    txnHash,
    mintAddress,
    transactionStatus,
    metadataStatus,
    errorMessage,
    tokenParams,
    setConnectedWallet,
    updateTokenParams,
    handleNext,
    handleBack,
    handleRetry,
    handleSubmit: handleTokenSubmit,
  };
};
