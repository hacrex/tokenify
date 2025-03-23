
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Separator } from '@/components/ui/separator';
import { BasicInfoSection } from './review/BasicInfoSection';
import { AuthoritiesSection } from './review/AuthoritiesSection';
import { SocialsSection } from './review/SocialsSection';
import { WalletSection } from './review/WalletSection';
import { CreateTokenButton } from './review/CreateTokenButton';
import { InfoAlert, TransactionAlert } from './review/ReviewAlert';

const ReviewStep: React.FC<WizardStepProps> = ({ 
  onNext, 
  onBack, 
  tokenParams,
  connectedWallet,
}) => {
  const createToken = () => {
    onNext();
  };
  
  return (
    <div>
      <InfoAlert />
      
      <div className="space-y-5 mb-8">
        <BasicInfoSection tokenParams={tokenParams} />
        
        <Separator className="my-6" />
        
        <AuthoritiesSection authorities={tokenParams.authorities} />
        
        {(tokenParams.socials?.twitter || 
          tokenParams.socials?.telegram || 
          tokenParams.socials?.discord || 
          tokenParams.socials?.medium) && (
          <>
            <Separator className="my-6" />
            <SocialsSection socials={tokenParams.socials} />
          </>
        )}
        
        <Separator className="my-6" />
        
        <WalletSection connectedWallet={connectedWallet} />
        
        <TransactionAlert />
      </div>
      
      <CreateTokenButton onClick={createToken} />
    </div>
  );
};

export default ReviewStep;
