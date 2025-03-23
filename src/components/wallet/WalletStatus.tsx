
import React from 'react';
import { ChevronDown } from 'lucide-react';

interface WalletStatusProps {
  walletName: string;
  walletIcon?: string;
  shortenedAddress: string;
  isDropdownOpen: boolean;
  onClick: () => void;
}

const WalletStatus: React.FC<WalletStatusProps> = ({
  walletName,
  walletIcon,
  shortenedAddress,
  isDropdownOpen,
  onClick
}) => {
  return (
    <button 
      onClick={onClick} 
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary/10 to-secondary/10 hover:from-primary/20 hover:to-secondary/20 transition-colors border border-border/60"
    >
      <div className="text-xl">
        {walletIcon && (
          <img src={walletIcon} alt={walletName} className="w-5 h-5" />
        )}
      </div>
      <span className="text-sm font-medium">{shortenedAddress}</span>
      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
    </button>
  );
};

export default WalletStatus;
