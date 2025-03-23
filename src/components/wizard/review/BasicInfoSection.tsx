
import React from 'react';
import { TokenParams } from '@/types/token';
import { InfoItem } from './InfoItem';

interface BasicInfoSectionProps {
  tokenParams: TokenParams;
}

export const BasicInfoSection: React.FC<BasicInfoSectionProps> = ({ tokenParams }) => {
  return (
    <div className="grid md:grid-cols-2 gap-4">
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
  );
};
