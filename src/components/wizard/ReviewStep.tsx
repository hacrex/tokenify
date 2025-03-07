
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Circle, CheckCircle2, Info, AlertTriangle, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { Separator } from '@/components/ui/separator';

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
      <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-start">
        <Info className="w-5 h-5 text-primary mr-3 mt-0.5 flex-shrink-0" />
        <p className="text-sm">
          Review your token's parameters carefully. Once created, some properties cannot be changed.
        </p>
      </div>
      
      <div className="space-y-5 mb-8">
        <div className="grid md:grid-cols-2 gap-4">
          <InfoItem 
            label="Token Name" 
            value={tokenParams.name}
            isRequired
          />
          <InfoItem 
            label="Token Symbol" 
            value={tokenParams.symbol?.toUpperCase()} 
            isRequired
          />
          <InfoItem 
            label="Total Supply" 
            value={Number(tokenParams.supply).toLocaleString()} 
            isRequired
          />
          <InfoItem 
            label="Decimals" 
            value={tokenParams.decimals.toString()} 
            isRequired
          />
          <InfoItem 
            label="Website" 
            value={tokenParams.website || "Not specified"} 
            isRequired={false}
          />
          <InfoItem 
            label="Description" 
            value={tokenParams.description || "Not specified"} 
            isRequired={false}
          />
        </div>
        
        <Separator className="my-6" />
        
        <div>
          <h3 className="font-medium mb-2">Connected Wallet</h3>
          <p className="text-sm">
            {connectedWallet === 'phantom' && '🌗 Phantom Wallet'}
            {connectedWallet === 'solflare' && '🔆 Solflare Wallet'}
            {connectedWallet === 'backpack' && '🎒 Backpack Wallet'}
          </p>
        </div>
        
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Important: Transaction Fee Required</p>
            <p className="text-sm text-muted-foreground">
              Creating a token on Solana requires a small network fee (paid in SOL) from your connected wallet.
            </p>
          </div>
        </div>
      </div>
      
      <Button 
        onClick={createToken} 
        className="w-full bg-gradient-to-r from-primary to-secondary"
        size="lg"
      >
        Create My Token
      </Button>
    </div>
  );
};

interface InfoItemProps {
  label: string;
  value: string;
  isRequired: boolean;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value, isRequired }) => {
  return (
    <div className="bg-muted/30 p-3 rounded-md">
      <div className="text-sm text-muted-foreground mb-1 flex items-center">
        {label}
        {isRequired && (
          <span className="ml-1 text-primary">*</span>
        )}
      </div>
      <div className="font-medium">
        {value || <span className="text-muted-foreground">Not provided</span>}
      </div>
    </div>
  );
};

export default ReviewStep;
