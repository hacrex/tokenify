
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ChevronDown, ExternalLink, Copy, Check, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

interface WalletConnectProps {
  onConnect?: (walletId: string) => void;
}

const WalletConnect: React.FC<WalletConnectProps> = ({
  onConnect
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { wallet, publicKey, disconnect, connected } = useWallet();
  const { setVisible } = useWalletModal();

  const walletAddress = useMemo(() => publicKey?.toBase58() || null, [publicKey]);
  const shortenedAddress = walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : '';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (connected && wallet && onConnect) {
      onConnect(wallet.adapter.name);
    }
  }, [connected, wallet, onConnect]);

  const handleConnectClick = () => {
    setVisible(true);
  };

  const handleDisconnectClick = async () => {
    try {
      await disconnect();
      setIsDropdownOpen(false);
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
    <div ref={dropdownRef} className="relative z-10 px-0">
      {connected ? (
        <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary/10 to-secondary/10 hover:from-primary/20 hover:to-secondary/20 transition-colors border border-border/60">
          <div className="text-xl">
            {wallet?.adapter.icon && (
              <img src={wallet.adapter.icon} alt={wallet.adapter.name} className="w-5 h-5" />
            )}
          </div>
          <span className="text-sm font-medium">{shortenedAddress}</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        <Button onClick={handleConnectClick} className="relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 transition-all duration-300 mx-0 py-0 rounded-sm font-semibold text-xs text-center my-[8px] px-[4px]">
          <span className="mr-2 my-0 font-normal">
            <Wallet className="w-4 h-4 text-white" />
          </span>
          <span className="text-white">Connect Wallet</span>
        </Button>
      )}
      
      <AnimatePresence>
        {isDropdownOpen && connected && (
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
    </div>
  );
};

export default WalletConnect;
