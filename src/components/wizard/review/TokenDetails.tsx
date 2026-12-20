
import React from 'react';
import { Separator } from '@/components/ui/separator';
import InfoItem from './InfoItem';
import { TokenParams } from '@/types/token';

interface TokenDetailsProps {
  tokenParams: TokenParams;
}

const TokenDetails: React.FC<TokenDetailsProps> = ({ tokenParams }) => {
  // Format large numbers with proper suffix (B for billion, M for million, etc.)
  const formatLargeNumber = (value: string | number): string => {
    const num = Number(value);
    if (isNaN(num)) return "0";
    
    if (num >= 1_000_000_000) {
      return (num / 1_000_000_000).toFixed(1) + 'B';
    } else if (num >= 1_000_000) {
      return (num / 1_000_000).toFixed(1) + 'M';
    } else if (num >= 1_000) {
      return (num / 1_000).toFixed(1) + 'K';
    }
    
    return num.toLocaleString();
  };

  return (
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
          value={formatLargeNumber(tokenParams.supply)} 
          isRequired
        />
        <InfoItem 
          label="Decimals" 
          value={tokenParams.decimals.toString()} 
          isRequired
        />
        <InfoItem
          label="Token Standard"
          value={tokenParams.standard === 'token2022' ? 'Token-2022' : 'Classic SPL'}
          isRequired={false}
        />
        {tokenParams.standard === 'token2022' && tokenParams.transferFee?.basisPoints ? (
          <InfoItem
            label="Transfer Fee"
            value={`${tokenParams.transferFee.basisPoints / 100}% per transfer${
              tokenParams.transferFee.maxFee ? `, max ${tokenParams.transferFee.maxFee}` : ''
            }${tokenParams.transferFee.lockConfig ? ', locked forever' : ', you can change it later'}`}
            isRequired={false}
          />
        ) : null}
        {tokenParams.standard === 'token2022' && tokenParams.nonTransferable ? (
          <InfoItem label="Transfers" value="Non-transferable (soulbound)" isRequired={false} />
        ) : null}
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
    </div>
  );
};

export default TokenDetails;
