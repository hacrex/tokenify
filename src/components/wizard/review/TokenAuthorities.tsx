
import React from 'react';
import { LockIcon, PlusCircle, Pencil } from 'lucide-react';
import AuthorityItem from './AuthorityItem';
import { TokenParams } from '@/types/token';

interface TokenAuthoritiesProps {
  tokenParams: TokenParams;
}

const TokenAuthorities: React.FC<TokenAuthoritiesProps> = ({ tokenParams }) => {
  return (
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
  );
};

export default TokenAuthorities;
