import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WandSparkles, ArrowLeft, ArrowRight, Check, AlertTriangle, Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import ConnectWalletStep from '@/components/wizard/ConnectWalletStep';
import TokenParametersStep from '@/components/wizard/TokenParametersStep';
import ReviewStep from '@/components/wizard/ReviewStep';
import ConfirmationStep from '@/components/wizard/ConfirmationStep';
import ProgressBar from '@/components/wizard/ProgressBar';

export type TokenParams = {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  website?: string;
  description?: string;
  logo?: string | null;
  authorities?: {
    freeze: boolean;
    mint: boolean;
    update: boolean;
  };
  socials?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
  };
  creatorInfo?: {
    name?: string;
  };
};

export type WizardStepProps = {
  onNext: () => void;
  onBack: () => void;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  tokenParams: TokenParams;
  connectedWallet: string | null;
  setConnectedWallet: (wallet: string | null) => void;
};

const TokenCreationWizard: React.FC = () => {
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
    if (currentStep < steps.length - 1) {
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
        />
      ),
    },
  ];

  const currentTitle = steps[currentStep]?.title || '';
  
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <ProgressBar currentStep={currentStep} totalSteps={steps.length} steps={steps} />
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
        
        {currentStep < steps.length - 1 && currentStep > 0 && (
          <div className="flex justify-between mt-8">
            <Button 
              variant="outline" 
              onClick={handleBack}
              disabled={isSubmitting}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            
            <Button 
              onClick={handleNext}
              disabled={
                (currentStep === 0 && !connectedWallet) ||
                (currentStep === 1 && (!tokenParams.name || !tokenParams.symbol || !tokenParams.supply)) ||
                isSubmitting
              }
            >
              {currentStep === steps.length - 2 ? (
                <>
                  {isSubmitting ? (
                    <>
                      <Loader className="mr-2 h-4 w-4 animate-spin" />
                      Processing
                    </>
                  ) : (
                    <>
                      Create Token
                      <Check className="ml-2 h-4 w-4" />
                    </>
                  )}
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TokenCreationWizard;
