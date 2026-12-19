
import React from 'react';
import { LockIcon, PlusCircle, Pencil } from 'lucide-react';
import AuthorityItem from './AuthorityItem';
import { TokenParams } from '@/types/token';
import { getFeeBreakdown } from '@/utils/token/feeCalculation';

interface TokenAuthoritiesProps {
  tokenParams: TokenParams;
}

const TokenAuthorities: React.FC<TokenAuthoritiesProps> = ({
  tokenParams
}) => {
  const fees = getFeeBreakdown(tokenParams.authorities);
  const feeAmount = fees.totalSol.toFixed(1);
  const hasFees = fees.totalSol > 0;
  
  // Helper function to format large numbers
  const formatLargeNumber = (num: string | number): string => {
    const value = typeof num === 'string' ? parseFloat(num) : num;
    
    if (value >= 1_000_000_000) {
      return (value / 1_000_000_000).toFixed(1) + 'B';
    } else if (value >= 1_000_000) {
      return (value / 1_000_000).toFixed(1) + 'M';
    } else if (value >= 1_000) {
      return (value / 1_000).toFixed(1) + 'K';
    } else {
      return value.toString();
    }
  };
  
  return (
    <div>
      <h3 className="font-medium mb-3">Token Authorities</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <AuthorityItem 
          name="Freeze Authority" 
          enabled={tokenParams.authorities?.freeze === true} 
          icon={<LockIcon className="h-4 w-4" />} 
          fee={tokenParams.authorities?.freeze === false ? "+0.1 SOL" : undefined} 
        />
        <AuthorityItem 
          name="Mint Authority" 
          enabled={tokenParams.authorities?.mint === true} 
          icon={<PlusCircle className="h-4 w-4" />} 
          fee={tokenParams.authorities?.mint === false ? "+0.1 SOL" : undefined} 
        />
        <AuthorityItem 
          name="Update Authority" 
          enabled={tokenParams.authorities?.update === true} 
          icon={<Pencil className="h-4 w-4" />} 
          fee={tokenParams.authorities?.update === false ? "+0.1 SOL" : undefined} 
        />
      </div>
      
      {hasFees && (
        <div className="mt-3 text-right">
          <p className="text-sm font-medium">
            Total Fee: <span className="text-primary">{feeAmount} SOL</span>
          </p>
        </div>
      )}
    </div>
  );
};

export default TokenAuthorities;
