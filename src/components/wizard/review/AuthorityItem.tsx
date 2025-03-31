
import React from 'react';
import { Check, X } from 'lucide-react';

interface AuthorityItemProps {
  name: string;
  enabled: boolean;
  icon: React.ReactNode;
  fee?: string;
}

const AuthorityItem: React.FC<AuthorityItemProps> = ({ name, enabled, icon, fee }) => {
  return (
    <div className="flex items-center justify-between border border-border/60 rounded-lg p-3 relative">
      <div className="flex items-center gap-2">
        {icon}
        <span>{name}</span>
      </div>
      <div className="flex items-center gap-2">
        {enabled ? (
          <div className="bg-green-500/10 text-green-500 text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
            <Check className="h-3 w-3" />
            Enabled
          </div>
        ) : (
          <div className="bg-amber-500/10 text-amber-500 text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
            <X className="h-3 w-3" />
            Revoked
          </div>
        )}
      </div>
      
      {fee && (
        <div className="absolute top-2 right-2 text-primary font-medium text-sm">
          {fee}
        </div>
      )}
    </div>
  );
};

export default AuthorityItem;
