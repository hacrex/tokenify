
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WandSparkles, Gem } from 'lucide-react';
import ConnectWalletStep from '@/components/wizard/ConnectWalletStep';
import TokenParametersStep from '@/components/wizard/TokenParametersStep';
import ReviewStep from '@/components/wizard/ReviewStep';
import ConfirmationStep from '@/components/wizard/ConfirmationStep';
import ProgressBar from '@/components/wizard/ProgressBar';
import WizardNavigation from '@/components/wizard/WizardNavigation';
import { useTokenWizard } from '@/hooks/use-token-wizard';
import { WizardStepProps } from '@/types/token';
import { getRemainingTokenCreations } from '@/services/tokenService';

// Re-export the types for backward compatibility
export type { TokenParams, WizardStepProps } from '@/types/token';

const TokenCreationWizard: React.FC = () => {
  const {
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
  } = useTokenWizard();
  
  const remainingTokens = getRemainingTokenCreations();
  
  const steps = [
    {
      id: 'connect-wallet',
      title: 'Connect Wallet',
      component: (
        <ConnectWalletStep
          onNext={handleNext}
          onBack={handleBack}
          updateTokenParams={updateTokenParams}
          tokenParams={tokenParams}
          connectedWallet={connectedWallet}
          setConnectedWallet={setConnectedWallet}
        />
      ),
    },
    {
      id: 'token-parameters',
      title: 'Token Parameters',
      component: (
        <TokenParametersStep
          onNext={handleNext}
          onBack={handleBack}
          updateTokenParams={updateTokenParams}
          tokenParams={tokenParams}
          connectedWallet={connectedWallet}
          setConnectedWallet={setConnectedWallet}
        />
      ),
    },
    {
      id: 'review',
      title: 'Review & Confirm',
      component: (
        <ReviewStep
          onNext={handleSubmit}
          onBack={handleBack}
          updateTokenParams={updateTokenParams}
          tokenParams={tokenParams}
          connectedWallet={connectedWallet}
          setConnectedWallet={setConnectedWallet}
        />
      ),
    },
    {
      id: 'confirmation',
      title: 'Confirmation',
      component: (
        <ConfirmationStep
          onNext={() => {}}
          onBack={handleBack}
          updateTokenParams={updateTokenParams}
          tokenParams={tokenParams}
          connectedWallet={connectedWallet}
          setConnectedWallet={setConnectedWallet}
          txnHash={txnHash}
          mintAddress={mintAddress}
        />
      ),
    },
  ];

  const currentTitle = steps[currentStep]?.title || '';
  
  // Fix the type error by ensuring canProceed is always a boolean
  const canProceed = 
    (currentStep === 0 && Boolean(connectedWallet)) ||
    (currentStep === 1 && Boolean(tokenParams.name) && Boolean(tokenParams.symbol) && Boolean(tokenParams.supply)) ||
    currentStep > 1;
  
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <ProgressBar currentStep={currentStep} totalSteps={steps.length} steps={steps} />
      </div>
      
      <div className="flex items-center justify-between mb-4">
        <div></div>
        <div className="bg-primary/10 text-primary rounded-full px-4 py-1 flex items-center">
          <Gem className="w-4 h-4 mr-2" />
          <span className="text-sm font-medium">{remainingTokens} tokens remaining</span>
        </div>
      </div>
      
      <div className="bg-card rounded-xl shadow-sm border border-border p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <WandSparkles className="w-5 h-5 text-primary" />
          </div>
          <h2 className="text-2xl font-semibold">{currentTitle}</h2>
        </div>
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {steps[currentStep].component}
          </motion.div>
        </AnimatePresence>
        
        <WizardNavigation
          currentStep={currentStep}
          totalSteps={steps.length}
          handleBack={handleBack}
          handleNext={handleNext}
          isSubmitting={isSubmitting}
          canProceed={canProceed}
        />
      </div>
    </div>
  );
};

export default TokenCreationWizard;
