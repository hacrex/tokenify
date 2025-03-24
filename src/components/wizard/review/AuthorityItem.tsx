
import React from 'react';

interface AuthorityItemProps {
  name: string;
  enabled: boolean;
  icon: React.ReactNode;
}

const AuthorityItem: React.FC<AuthorityItemProps> = ({ name, enabled, icon }) => {
  return (
    <div className={`p-3 rounded-md border ${enabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/30'}`}>
      <div className="flex items-center gap-2">
        <div className={`${enabled ? 'text-primary' : 'text-muted-foreground'}`}>
          {icon}
        </div>
        <div className="text-sm font-medium">{name}</div>
      </div>
      <div className="mt-1 text-xs">
        {enabled ? (
          <span className="text-primary-foreground/70">Enabled</span>
        ) : (
          <span className="text-muted-foreground">Disabled</span>
        )}
      </div>
    </div>
  );
};

export default AuthorityItem;
