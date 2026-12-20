
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Separator } from '@/components/ui/separator';
import ReviewInfo from './review/ReviewInfo';
import TokenDetails from './review/TokenDetails';
import TokenAuthorities from './review/TokenAuthorities';
import SocialLinks from './review/SocialLinks';
import WalletInfo from './review/WalletInfo';
import TransactionWarning from './review/TransactionWarning';
import TransactionDetails from './review/TransactionDetails';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';

const ReviewStep: React.FC<WizardStepProps> = ({
  onNext,
  onBack,
  tokenParams,
  updateTokenParams,
  connectedWallet
}) => {
  return (
    <div className="w-full max-w-full">
      <ReviewInfo />
      
      <TokenDetails tokenParams={tokenParams} />
      
      <Separator className="my-6" />
      
      <TokenAuthorities tokenParams={tokenParams} />
      
      {(tokenParams.socials?.twitter || tokenParams.socials?.telegram || tokenParams.socials?.discord || tokenParams.socials?.medium) && (
        <>
          <Separator className="my-6" />
          <SocialLinks tokenParams={tokenParams} />
        </>
      )}
      
      <Separator className="my-6" />
      
      <WalletInfo connectedWallet={connectedWallet} />
      
      <Separator className="my-6" />

      <TransactionDetails tokenParams={tokenParams} updateTokenParams={updateTokenParams} />

      <div className="my-6">
        <TransactionWarning tokenParams={tokenParams} />
      </div>

      <div className="mt-8 flex justify-center sm:justify-end my-0 px-2 sm:px-4 md:px-[40px]">
        <Button 
          onClick={onNext} 
          className="bg-gradient-to-r from-primary to-secondary w-full sm:w-auto sm:px-6 md:px-10 lg:px-[120px]"
        >
          Create Token
          <Check className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default ReviewStep;
