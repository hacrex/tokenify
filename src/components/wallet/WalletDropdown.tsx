
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ExternalLink, Copy, Check, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@solana/wallet-adapter-react';

interface WalletDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  walletAddress: string;
}

const WalletDropdown: React.FC<WalletDropdownProps> = ({ 
  isOpen, 
  onClose,
  walletAddress 
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();
  const { wallet, disconnect } = useWallet();
  
  const shortenedAddress = walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : '';

  const handleDisconnectClick = async () => {
    try {
      await disconnect();
      onClose();
      toast({
        title: "Disconnected",
        description: "Your wallet has been disconnected"
      });
    } catch (error) {
      console.error('Wallet disconnection error:', error);
      toast({
        title: "Disconnection Failed",
        description: "Could not disconnect wallet. Please try again.",
        variant: "destructive"
      });
    }
  };

  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      setIsCopied(true);
      toast({
        title: "Copied",
        description: "Address copied to clipboard"
      });
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    }
  };

  const viewOnExplorer = () => {
    if (walletAddress) {
      // Use devnet explorer
      window.open(`https://explorer.solana.com/address/${walletAddress}?cluster=devnet`, '_blank');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute right-0 mt-2 w-72 rounded-xl glass-card overflow-hidden shadow-glass-card"
        >
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium">
                {wallet?.adapter.name} Wallet
              </h3>
              <div className="text-xl">
                {wallet?.adapter.icon && (
                  <img src={wallet.adapter.icon} alt={wallet.adapter.name} className="w-6 h-6" />
                )}
              </div>
            </div>
            
            <div className="p-3 rounded-lg bg-foreground/5 mb-3">
              <div className="text-xs text-muted-foreground mb-1">Address</div>
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium tracking-wide truncate">
                  {shortenedAddress}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={copyAddress} className="p-1 rounded-md hover:bg-foreground/10 transition-colors" aria-label="Copy address">
                    {isCopied ? <Check className="w-4 h-4 text-secondary" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button onClick={viewOnExplorer} className="p-1 rounded-md hover:bg-foreground/10 transition-colors" aria-label="View on explorer">
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col gap-1">
              <button onClick={handleDisconnectClick} className="flex items-center justify-between p-2 rounded-md text-destructive hover:bg-destructive/10 transition-colors">
                <span>Disconnect</span>
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WalletDropdown;
