
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Circle, CheckCircle2, Info, AlertTriangle, Edit, LockIcon, PlusCircle, Pencil, LinkIcon } from 'lucide-react';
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tokenParams.logo && (
            <div className="md:col-span-2 flex justify-center mb-2">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-primary/20">
                <img src={tokenParams.logo} alt="Token Logo" className="w-full h-full object-cover" />
              </div>
            </div>
          )}
          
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
            isRequired
          />
        </div>
        
        <Separator className="my-6" />
        
        <div>
          <h3 className="font-medium mb-3">Token Authorities</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <AuthorityItem 
              name="Freeze Authority" 
              enabled={tokenParams.authorities?.freeze || false}
              icon={<LockIcon className="h-4 w-4" />}
            />
            <AuthorityItem 
              name="Mint Authority" 
              enabled={tokenParams.authorities?.mint || false}
              icon={<PlusCircle className="h-4 w-4" />}
            />
            <AuthorityItem 
              name="Update Authority" 
              enabled={tokenParams.authorities?.update || false}
              icon={<Pencil className="h-4 w-4" />}
            />
          </div>
        </div>
        
        {(tokenParams.socials?.twitter || 
          tokenParams.socials?.telegram || 
          tokenParams.socials?.discord || 
          tokenParams.socials?.medium) && (
          <>
            <Separator className="my-6" />
            <div>
              <h3 className="font-medium mb-3">Social Links</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {tokenParams.socials?.twitter && (
                  <InfoItem label="Twitter" value={tokenParams.socials.twitter} isRequired={false} />
                )}
                {tokenParams.socials?.telegram && (
                  <InfoItem label="Telegram" value={tokenParams.socials.telegram} isRequired={false} />
                )}
                {tokenParams.socials?.discord && (
                  <InfoItem label="Discord" value={tokenParams.socials.discord} isRequired={false} />
                )}
                {tokenParams.socials?.medium && (
                  <InfoItem label="Medium" value={tokenParams.socials.medium} isRequired={false} />
                )}
              </div>
            </div>
          </>
        )}
        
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

interface AuthorityItemProps {
  name: string;
  enabled: boolean;
  icon: React.ReactNode;
}

const AuthorityItem: React.FC<AuthorityItemProps> = ({ name, enabled, icon }) => {
  return (
    <div className={`p-3 rounded-md border ${enabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/30'}`}>
      <div className="flex items-center gap-2">
        <div className={`${enabled ? 'text-primary' : 'text-muted-foreground'}`}>
          {icon}
        </div>
        <div className="text-sm font-medium">{name}</div>
      </div>
      <div className="mt-1 text-xs">
        {enabled ? (
          <span className="text-primary-foreground/70">Enabled</span>
        ) : (
          <span className="text-muted-foreground">Disabled</span>
        )}
      </div>
    </div>
  );
};

export default ReviewStep;
