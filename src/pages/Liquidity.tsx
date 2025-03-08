
import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import WalletConnect from '@/components/WalletConnect';
import { Coins } from 'lucide-react';

const Liquidity: React.FC = () => {
  const [selectedToken, setSelectedToken] = useState<string>('');
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const { toast } = useToast();

  // Check wallet connection status whenever WalletConnect state might change
  useEffect(() => {
    // We'll monitor for any wallet connection events
    const checkWalletStatus = () => {
      // For the demo, we're just checking local storage (mock implementation)
      const connected = localStorage.getItem('walletConnected') === 'true';
      setIsWalletConnected(connected);
    };
    
    // Initial check
    checkWalletStatus();
    
    // Set up event listener for wallet connection changes
    window.addEventListener('walletConnectionChanged', checkWalletStatus);
    
    return () => {
      window.removeEventListener('walletConnectionChanged', checkWalletStatus);
    };
  }, []);

  const handleTokenSelect = (value: string) => {
    setSelectedToken(value);
  };

  const handleCreateLiquidity = () => {
    if (!isWalletConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to create liquidity",
        variant: "destructive",
      });
      return;
    }

    if (!selectedToken) {
      toast({
        title: "No Token Selected",
        description: "Please select a token to continue",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Creating Liquidity Pool",
      description: "Processing your request...",
    });

    // Simulate creating liquidity
    setTimeout(() => {
      toast({
        title: "Success!",
        description: `Liquidity pool created for ${selectedToken}`,
      });
    }, 2000);
  };

  // Mock token list - in a real app, this would come from an API or the blockchain
  const availableTokens = [
    { value: 'meme-token', label: 'MEME Token' },
    { value: 'solana', label: 'SOL' },
    { value: 'usdc', label: 'USDC' },
    { value: 'ray', label: 'Raydium (RAY)' },
  ];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Create Raydium Liquidity Pool</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Provide liquidity for your Solana tokens and earn trading fees
          </p>
        </motion.div>
        
        <div className="max-w-3xl mx-auto">
          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Coins className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-2xl font-semibold">Create Liquidity Pool</h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">
                  For which token would you like to create a pool?
                </label>
                <Select onValueChange={handleTokenSelect}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose your token" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTokens.map((token) => (
                      <SelectItem key={token.value} value={token.value}>
                        {token.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {!isWalletConnected && (
                <div className="bg-muted p-4 rounded-lg text-center">
                  <p className="mb-4 text-sm text-muted-foreground">
                    Please connect your wallet to view your Raydium pools.
                  </p>
                  <WalletConnect />
                </div>
              )}
              
              {isWalletConnected && selectedToken && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-foreground">
                        Token Amount
                      </label>
                      <input 
                        type="number" 
                        className="w-full p-2 rounded-md border border-input bg-background"
                        placeholder="0.0"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-foreground">
                        SOL Amount
                      </label>
                      <input 
                        type="number" 
                        className="w-full p-2 rounded-md border border-input bg-background"
                        placeholder="0.0"
                      />
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <Button 
                      onClick={handleCreateLiquidity}
                      className="w-full"
                    >
                      Create Liquidity Pool
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Liquidity;
