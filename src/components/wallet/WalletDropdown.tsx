import React, { useState } from 'react';
<<<<<<< HEAD
=======
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
>>>>>>> 5deb623c4b73e808a410912c9b5625fcc4636ab9
import { Copy, ExternalLink, LogOut } from 'lucide-react';
import { truncateAddress } from '@/utils/format';
import { useToast } from '@/hooks/use-toast';
import { getExplorerUrl } from '@/utils/network';

<<<<<<< HEAD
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
  
=======
const WalletDropdown = () => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { publicKey, disconnect } = useWallet();
  
  // Get wallet address from context
  const walletAddress = publicKey?.toBase58() || "";
  
>>>>>>> 5deb623c4b73e808a410912c9b5625fcc4636ab9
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
<<<<<<< HEAD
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
=======
      window.open(`https://explorer.solana.com/address/${walletAddress}`, '_blank');
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
      
      toast({
        title: "Wallet Disconnected",
        description: "Your wallet has been disconnected successfully"
      });
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      
      toast({
        title: "Disconnection Failed",
        description: "There was an error disconnecting your wallet",
        variant: "destructive"
      });
    }
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="p-0 bg-transparent h-auto hover:bg-transparent">
          <span className="sr-only">Open wallet menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-popover shadow-md border border-border">
        <DropdownMenuItem onClick={copyAddress} className="flex items-center cursor-pointer">
          <Copy className="mr-2 h-4 w-4" />
          <span>Copy Address</span>
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={viewInExplorer} className="flex items-center cursor-pointer">
          <ExternalLink className="mr-2 h-4 w-4" />
          <span>View on Explorer</span>
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={handleDisconnect} className="flex items-center text-destructive cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Disconnect</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
>>>>>>> 5deb623c4b73e808a410912c9b5625fcc4636ab9
  );
};

export default WalletDropdown;