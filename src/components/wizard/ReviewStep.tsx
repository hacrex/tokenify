
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Separator } from '@/components/ui/separator';
import ReviewInfo from './review/ReviewInfo';
import TokenDetails from './review/TokenDetails';
import TokenAuthorities from './review/TokenAuthorities';
import SocialLinks from './review/SocialLinks';
import WalletInfo from './review/WalletInfo';
import TransactionWarning from './review/TransactionWarning';

const ReviewStep: React.FC<WizardStepProps> = ({ 
  onNext, 
  onBack, 
  tokenParams,
  connectedWallet,
}) => {
  return (
    <div>
      <ReviewInfo />
      
      <TokenDetails tokenParams={tokenParams} />
      
      <Separator className="my-6" />
      
      <TokenAuthorities tokenParams={tokenParams} />
      
      {(tokenParams.socials?.twitter || 
        tokenParams.socials?.telegram || 
        tokenParams.socials?.discord || 
        tokenParams.socials?.medium) && (
        <>
          <Separator className="my-6" />
          <SocialLinks tokenParams={tokenParams} />
        </>
      )}
      
      <Separator className="my-6" />
      
      <WalletInfo connectedWallet={connectedWallet} />
      
      <div className="my-6">
        <TransactionWarning tokenParams={tokenParams} />
      </div>
      
      {/* Removed the duplicate Create Token button as requested */}
    </div>
  );
};

export default ReviewStep;
