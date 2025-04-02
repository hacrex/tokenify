
import React, { useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { LockIcon, PlusCircle, Pencil } from 'lucide-react';
import { TokenParams } from '@/components/TokenCreationWizard';

interface AuthoritiesSectionProps {
  authorities: {
    freeze: boolean;
    mint: boolean;
    update: boolean;
  };
  handleAuthorityChange: (authority: keyof TokenParams['authorities']) => void;
}

const TokenAuthoritiesSection: React.FC<AuthoritiesSectionProps> = ({
  authorities,
  handleAuthorityChange,
}) => {
  // Initialize authorities on component mount if they're not already set
  useEffect(() => {
    // Default all authorities to true on first render if they're undefined
    if (authorities.freeze === undefined) handleAuthorityChange('freeze');
    if (authorities.mint === undefined) handleAuthorityChange('mint');
    if (authorities.update === undefined) handleAuthorityChange('update');
  }, []);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Token Authorities</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Solana tokens have 3 authorities. Enable the ones you need:
      </p>
      
      <div className="mb-4">
        <p className="text-sm text-amber-500 font-medium">
          *All 3 options are pre-selected by default, unselect them to turn them off and incur a fee.
        </p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-4">
        <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <LockIcon className="h-5 w-5 text-primary" />
              <h4 className="font-medium">Freeze Authority</h4>
            </div>
            <Switch 
              checked={authorities.freeze === true}
              onCheckedChange={() => handleAuthorityChange('freeze')}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Allows you to freeze token accounts of holders
          </p>
          {authorities.freeze === false && (
            <div className="absolute top-2 right-2 text-primary font-medium text-sm">
              +0.1 SOL
            </div>
          )}
        </div>
        
        <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary" />
              <h4 className="font-medium">Mint Authority</h4>
            </div>
            <Switch 
              checked={authorities.mint === true}
              onCheckedChange={() => handleAuthorityChange('mint')}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Allows you to mint more supply of your token
          </p>
          {authorities.mint === false && (
            <div className="absolute top-2 right-2 text-primary font-medium text-sm">
              +0.1 SOL
            </div>
          )}
        </div>
        
        <div className="border border-border rounded-lg p-4 hover:border-primary/30 transition-colors relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-primary" />
              <h4 className="font-medium">Update Authority</h4>
            </div>
            <Switch 
              checked={authorities.update === true}
              onCheckedChange={() => handleAuthorityChange('update')}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Allows you to update token metadata
          </p>
          {authorities.update === false && (
            <div className="absolute top-2 right-2 text-primary font-medium text-sm">
              +0.1 SOL
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TokenAuthoritiesSection;
