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
      className="flex items-center gap-2 rounded-md border border-input bg-card px-3 py-1.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {walletIcon && (
        <img src={walletIcon} alt={walletName} className="w-5 h-5" />
      )}
      <span className="text-sm font-medium">{shortenedAddress}</span>
      <ChevronDown 
        className={`w-4 h-4 transition-transform duration-200 ${
          isDropdownOpen ? 'rotate-180' : ''
        }`} 
      />
    </button>
  );
};

export default WalletStatus;