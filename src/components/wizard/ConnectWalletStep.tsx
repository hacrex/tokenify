
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Button } from '@/components/ui/button';
import { Wallet, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

const WALLET_OPTIONS = [
  { id: 'phantom', name: 'Phantom', logo: '🌗' },
  { id: 'solflare', name: 'Solflare', logo: '🔆' },
  { id: 'backpack', name: 'Backpack', logo: '🎒' },
];

const ConnectWalletStep: React.FC<WizardStepProps> = ({ 
  onNext, 
  onBack, 
  connectedWallet, 
  setConnectedWallet 
}) => {
  const { toast } = useToast();
  const [selectedWallet, setSelectedWallet] = React.useState<string | null>(connectedWallet);
  const [isConnecting, setIsConnecting] = React.useState(false);

  const connectWallet = async (walletId: string) => {
    setSelectedWallet(walletId);
    setIsConnecting(true);
    
    // Simulate wallet connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Mock successful connection
    setConnectedWallet(walletId);
    setIsConnecting(false);
    
    toast({
      title: "Wallet Connected",
      description: `Successfully connected to ${WALLET_OPTIONS.find(w => w.id === walletId)?.name}`,
    });
    
    // Automatically proceed to next step after wallet connection
    setTimeout(onNext, 500);
  };

  const handleDisconnect = () => {
    setConnectedWallet(null);
    setSelectedWallet(null);
    
    toast({
      title: "Wallet Disconnected",
      description: "Your wallet has been disconnected",
    });
  };

  return (
    <div>
      {!connectedWallet ? (
        <>
          <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-start">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
            <p className="text-sm">
              You'll need a Solana wallet to create a token. Connect an existing wallet or create a new one to continue.
            </p>
          </div>
          
          <div className="space-y-3">
            {WALLET_OPTIONS.map((wallet) => (
              <motion.button
                key={wallet.id}
                onClick={() => connectWallet(wallet.id)}
                className={`
                  w-full flex items-center justify-between p-4 rounded-lg border
                  ${selectedWallet === wallet.id 
                    ? 'border-primary bg-primary/5' 
                    : 'border-border hover:bg-muted/50'
                  }
                  transition-all duration-300
                `}
                whileTap={{ scale: 0.98 }}
                disabled={isConnecting}
              >
                <div className="flex items-center">
                  <div className="text-2xl mr-3">{wallet.logo}</div>
                  <div>
                    <h3 className="font-medium">{wallet.name}</h3>
                    <p className="text-sm text-muted-foreground">Connect to {wallet.name} wallet</p>
                  </div>
                </div>
                {selectedWallet === wallet.id && isConnecting ? (
                  <div className="w-5 h-5 rounded-full border-2 border-t-transparent border-primary animate-spin" />
                ) : (
                  selectedWallet === wallet.id && !isConnecting && connectedWallet && (
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  )
                )}
              </motion.button>
            ))}
          </div>
          
          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Don't have a wallet yet?
            </p>
            <Button variant="outline" asChild>
              <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer">
                <Wallet className="mr-2 w-4 h-4" />
                Create a new wallet
              </a>
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-6 flex items-start">
            <CheckCircle2 className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium">Wallet Connected</p>
              <p className="text-sm text-muted-foreground">
                You're connected with {WALLET_OPTIONS.find(w => w.id === connectedWallet)?.name}
              </p>
            </div>
          </div>
          
          <div className="flex justify-between items-center mt-6">
            <Button variant="outline" onClick={handleDisconnect}>
              Disconnect Wallet
            </Button>
            <Button onClick={onNext}>
              Continue to Token Setup
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default ConnectWalletStep;
