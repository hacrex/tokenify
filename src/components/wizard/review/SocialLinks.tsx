
import React from 'react';
import InfoItem from './InfoItem';
import { TokenParams } from '@/types/token';

interface SocialLinksProps {
  tokenParams: TokenParams;
}

const SocialLinks: React.FC<SocialLinksProps> = ({ tokenParams }) => {
  // If no social links, return null
  if (!tokenParams.socials?.twitter && 
      !tokenParams.socials?.telegram && 
      !tokenParams.socials?.discord && 
      !tokenParams.socials?.medium) {
    return null;
  }
  
  return (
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
  );
};

export default SocialLinks;
