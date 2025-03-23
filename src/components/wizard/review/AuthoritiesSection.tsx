
import React from 'react';
import { TokenParams } from '@/types/token';
import { AuthorityItem } from './AuthorityItem';
import { LockIcon, PlusCircle, Pencil } from 'lucide-react';

interface AuthoritiesSectionProps {
  authorities?: {
    freeze: boolean;
    mint: boolean;
    update: boolean;
  };
}

export const AuthoritiesSection: React.FC<AuthoritiesSectionProps> = ({ authorities }) => {
  return (
    <div>
      <h3 className="font-medium mb-3">Token Authorities</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <AuthorityItem 
          name="Freeze Authority" 
          enabled={authorities?.freeze || false}
          icon={<LockIcon className="h-4 w-4" />}
        />
        <AuthorityItem 
          name="Mint Authority" 
          enabled={authorities?.mint || false}
          icon={<PlusCircle className="h-4 w-4" />}
        />
        <AuthorityItem 
          name="Update Authority" 
          enabled={authorities?.update || false}
          icon={<Pencil className="h-4 w-4" />}
        />
      </div>
    </div>
  );
};
