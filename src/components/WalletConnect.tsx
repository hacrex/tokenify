
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ChevronDown, ExternalLink, Copy, Check, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

// Define the wallet adapter interfaces - in production, this would use real Solana wallet adapters
interface WalletAdapter {
  id: string;
  name: string;
  logo: string;
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  publicKey?: string | null;
}

const MOCK_WALLETS: WalletAdapter[] = [
  { 
    id: 'phantom', 
    name: 'Phantom', 
    logo: '🌗',
    connect: async () => {
      // In production: return await window.phantom?.solana.connect() 
      console.log('Connecting to Phantom wallet...');
      // Simulate successful connection
      localStorage.setItem('walletConnected', 'true');
      localStorage.setItem('connectedWallet', 'phantom');
      localStorage.setItem('walletPublicKey', 'FZLEu1A3mSg8KriNRdCxw5dPNCqMaDhHDVYQXtsJe1y2');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
      return true;
    },
    disconnect: async () => {
      // In production: await window.phantom?.solana.disconnect()
      console.log('Disconnecting from Phantom wallet...');
      localStorage.removeItem('walletConnected');
      localStorage.removeItem('connectedWallet');
      localStorage.removeItem('walletPublicKey');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
    }
  },
  { 
    id: 'solflare', 
    name: 'Solflare', 
    logo: '🔆',
    connect: async () => {
      // In production: Similar to Phantom but for Solflare
      console.log('Connecting to Solflare wallet...');
      // Simulate successful connection
      localStorage.setItem('walletConnected', 'true');
      localStorage.setItem('connectedWallet', 'solflare');
      localStorage.setItem('walletPublicKey', 'FZLEu1A3mSg8KriNRdCxw5dPNCqMaDhHDVYQXtsJe1y2');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
      return true;
    },
    disconnect: async () => {
      // In production: await solflareWallet.disconnect()
      console.log('Disconnecting from Solflare wallet...');
      localStorage.removeItem('walletConnected');
      localStorage.removeItem('connectedWallet');
      localStorage.removeItem('walletPublicKey');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
    }
  },
  { 
    id: 'backpack', 
    name: 'Backpack', 
    logo: '🎒',
    connect: async () => {
      // In production: Similar but for Backpack
      console.log('Connecting to Backpack wallet...');
      // Simulate successful connection
      localStorage.setItem('walletConnected', 'true');
      localStorage.setItem('connectedWallet', 'backpack');
      localStorage.setItem('walletPublicKey', 'FZLEu1A3mSg8KriNRdCxw5dPNCqMaDhHDVYQXtsJe1y2');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
      return true;
    },
    disconnect: async () => {
      // In production: await backpackWallet.disconnect()
      console.log('Disconnecting from Backpack wallet...');
      localStorage.removeItem('walletConnected');
      localStorage.removeItem('connectedWallet');
      localStorage.removeItem('walletPublicKey');
      
      // Dispatch a custom event that wallet connection changed
      window.dispatchEvent(new Event('walletConnectionChanged'));
    }
  },
];

interface WalletConnectProps {
  onConnect?: (walletId: string) => void;
}

const WalletConnect: React.FC<WalletConnectProps> = ({ onConnect }) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // The wallet address would come from the connected wallet
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const shortenedAddress = walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : '';
  
  // Check if wallet is already connected on mount
  useEffect(() => {
    const savedWallet = localStorage.getItem('connectedWallet');
    const savedPublicKey = localStorage.getItem('walletPublicKey');
    
    if (savedWallet) {
      setConnectedWallet(savedWallet);
      setWalletAddress(savedPublicKey);
    }
  }, []);
  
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
  
  const connectWallet = async (walletId: string) => {
    setSelectedWallet(walletId);
    
    toast({
      title: "Connecting...",
      description: "Waiting for wallet approval",
    });
    
    // Find the wallet adapter
    const walletAdapter = MOCK_WALLETS.find(w => w.id === walletId);
    
    if (!walletAdapter) {
      toast({
        title: "Error",
        description: "Wallet not found",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Connect to wallet
      const success = await walletAdapter.connect();
      
      if (success) {
        setConnectedWallet(walletId);
        setWalletAddress('FZLEu1A3mSg8KriNRdCxw5dPNCqMaDhHDVYQXtsJe1y2'); // In production, this would be the actual public key
        setIsDropdownOpen(false);
        
        toast({
          title: "Connected",
          description: `Successfully connected to ${walletAdapter.name}`,
        });
        
        // Notify parent component about successful connection
        if (onConnect) {
          onConnect(walletId);
        }
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      toast({
        title: "Connection Failed",
        description: "Could not connect to wallet. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const disconnectWallet = async () => {
    const walletToDisconnect = MOCK_WALLETS.find(w => w.id === connectedWallet);
    
    if (!walletToDisconnect) {
      return;
    }
    
    try {
      await walletToDisconnect.disconnect();
      setConnectedWallet(null);
      setSelectedWallet(null);
      setWalletAddress(null);
      setIsDropdownOpen(false);
      
      toast({
        title: "Disconnected",
        description: "Your wallet has been disconnected",
      });
    } catch (error) {
      console.error('Wallet disconnection error:', error);
      toast({
        title: "Disconnection Failed",
        description: "Could not disconnect wallet. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      setIsCopied(true);
      
      toast({
        title: "Copied",
        description: "Address copied to clipboard",
      });
      
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    }
  };
  
  const viewOnExplorer = () => {
    if (walletAddress) {
      window.open(`https://explorer.solana.com/address/${walletAddress}`, '_blank');
    }
  };
  
  return (
    <div className="relative z-10" ref={dropdownRef}>
      {connectedWallet ? (
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary/10 to-secondary/10 hover:from-primary/20 hover:to-secondary/20 transition-colors border border-border/60"
        >
          <div className="text-xl">
            {MOCK_WALLETS.find(w => w.id === connectedWallet)?.logo}
          </div>
          <span className="text-sm font-medium">{shortenedAddress}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isDropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      ) : (
        <Button 
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="relative overflow-hidden button-glow"
        >
          <span className="mr-2">
            <Wallet className="w-4 h-4" />
          </span>
          Connect Wallet
        </Button>
      )}
      
      <AnimatePresence>
        {isDropdownOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-72 rounded-xl glass-card overflow-hidden shadow-glass-card"
          >
            {connectedWallet ? (
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium">
                    {MOCK_WALLETS.find(w => w.id === connectedWallet)?.name} Wallet
                  </h3>
                  <div className="text-xl">
                    {MOCK_WALLETS.find(w => w.id === connectedWallet)?.logo}
                  </div>
                </div>
                
                <div className="p-3 rounded-lg bg-foreground/5 mb-3">
                  <div className="text-xs text-muted-foreground mb-1">Address</div>
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium tracking-wide truncate">
                      {shortenedAddress}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={copyAddress}
                        className="p-1 rounded-md hover:bg-foreground/10 transition-colors"
                        aria-label="Copy address"
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 text-secondary" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={viewOnExplorer}
                        className="p-1 rounded-md hover:bg-foreground/10 transition-colors"
                        aria-label="View on explorer"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-1">
                  <button
                    onClick={disconnectWallet}
                    className="flex items-center justify-between p-2 rounded-md text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <span>Disconnect</span>
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="p-4 border-b border-white/5">
                  <h3 className="font-medium">Connect a wallet</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select a wallet to connect to our dApp
                  </p>
                </div>
                <div className="p-2">
                  {MOCK_WALLETS.map((wallet) => (
                    <button
                      key={wallet.id}
                      onClick={() => connectWallet(wallet.id)}
                      className={`
                        w-full flex items-center justify-between p-3 rounded-lg
                        ${selectedWallet === wallet.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-foreground/5'}
                        transition-colors
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{wallet.logo}</div>
                        <span className="font-medium">{wallet.name}</span>
                      </div>
                      {selectedWallet === wallet.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="w-4 h-4 rounded-full border-2 border-primary flex items-center justify-center"
                        >
                          <div className="w-2 h-2 rounded-full bg-primary" />
                        </motion.div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WalletConnect;
