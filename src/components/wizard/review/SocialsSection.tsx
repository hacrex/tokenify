
import React from 'react';
import { TokenParams } from '@/types/token';
import { InfoItem } from './InfoItem';

interface SocialsSectionProps {
  socials?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
  };
}

export const SocialsSection: React.FC<SocialsSectionProps> = ({ socials }) => {
  if (!socials?.twitter && !socials?.telegram && !socials?.discord && !socials?.medium) {
    return null;
  }
  
  return (
    <div>
      <h3 className="font-medium mb-3">Social Links</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {socials?.twitter && (
          <InfoItem label="Twitter" value={socials.twitter} isRequired={false} />
        )}
        {socials?.telegram && (
          <InfoItem label="Telegram" value={socials.telegram} isRequired={false} />
        )}
        {socials?.discord && (
          <InfoItem label="Discord" value={socials.discord} isRequired={false} />
        )}
        {socials?.medium && (
          <InfoItem label="Medium" value={socials.medium} isRequired={false} />
        )}
      </div>
    </div>
  );
};
