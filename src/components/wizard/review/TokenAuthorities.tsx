
import React from 'react';
import { LockIcon, PlusCircle, Pencil } from 'lucide-react';
import AuthorityItem from './AuthorityItem';
import { TokenParams } from '@/types/token';

interface TokenAuthoritiesProps {
  tokenParams: TokenParams;
}

const TokenAuthorities: React.FC<TokenAuthoritiesProps> = ({ tokenParams }) => {
  const calculateFee = () => {
    let fee = 0;
    if (!tokenParams.authorities?.freeze) fee += 0.1;
    if (!tokenParams.authorities?.mint) fee += 0.1;
    if (!tokenParams.authorities?.update) fee += 0.1;
    return fee.toFixed(1);
  };
  
  const feeAmount = calculateFee();
  const hasFees = parseFloat(feeAmount) > 0;

  return (
    <div>
      <h3 className="font-medium mb-3">Token Authorities</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <AuthorityItem 
          name="Freeze Authority" 
          enabled={tokenParams.authorities?.freeze || false}
          icon={<LockIcon className="h-4 w-4" />}
          fee={!tokenParams.authorities?.freeze ? "+0.1 SOL" : undefined}
        />
        <AuthorityItem 
          name="Mint Authority" 
          enabled={tokenParams.authorities?.mint || false}
          icon={<PlusCircle className="h-4 w-4" />}
          fee={!tokenParams.authorities?.mint ? "+0.1 SOL" : undefined}
        />
        <AuthorityItem 
          name="Update Authority" 
          enabled={tokenParams.authorities?.update || false}
          icon={<Pencil className="h-4 w-4" />}
          fee={!tokenParams.authorities?.update ? "+0.1 SOL" : undefined}
        />
      </div>
      
      {hasFees && (
        <div className="mt-3 text-right">
          <p className="text-sm font-medium">
            Total Fee: <span className="text-primary">{feeAmount} SOL</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Funds will be sent to: nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3
          </p>
        </div>
      )}
    </div>
  );
};

export default TokenAuthorities;
