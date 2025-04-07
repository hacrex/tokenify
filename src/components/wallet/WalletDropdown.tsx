import React, { useState } from 'react';
import { Copy, ExternalLink, LogOut } from 'lucide-react';
import { truncateAddress } from '@/utils/format';
import { useToast } from '@/hooks/use-toast';
import { getExplorerUrl } from '@/utils/network';

interface WalletDropdownProps {
  walletAddress: string;
  onDisconnect: () => void;
}

const WalletDropdown: React.FC<WalletDropdownProps> = ({ 
  walletAddress,
  onDisconnect
}) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  
  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      
      toast({
        title: "Address copied",
        description: "Wallet address copied to clipboard"
      });
      
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  const viewInExplorer = () => {
    if (walletAddress) {
      window.open(getExplorerUrl('address', walletAddress), '_blank');
    }
  };

  return (
    <div className="py-1">
      <button
        onClick={copyAddress}
        className="flex w-full items-center px-4 py-2 text-sm hover:bg-muted/50 transition-colors"
      >
        <Copy className="mr-2 h-4 w-4" />
        <span>Copy Address</span>
      </button>
      
      <button
        onClick={viewInExplorer}
        className="flex w-full items-center px-4 py-2 text-sm hover:bg-muted/50 transition-colors"
      >
        <ExternalLink className="mr-2 h-4 w-4" />
        <span>View on Explorer</span>
      </button>
      
      <button
        onClick={onDisconnect}
        className="flex w-full items-center px-4 py-2 text-sm text-destructive hover:bg-muted/50 transition-colors"
      >
        <LogOut className="mr-2 h-4 w-4" />
        <span>Disconnect</span>
      </button>
    </div>
  );
};

export default WalletDropdown;