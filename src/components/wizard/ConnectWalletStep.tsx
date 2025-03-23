
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { Button } from '@/components/ui/button';
import { Wallet, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import WalletConnect from '@/components/WalletConnect';
import { useWallet } from '@solana/wallet-adapter-react';

const ConnectWalletStep: React.FC<WizardStepProps> = ({ 
  onNext, 
  onBack, 
  connectedWallet, 
  setConnectedWallet 
}) => {
  const { toast } = useToast();
  const { connected, publicKey, wallet, disconnect } = useWallet();
  
  const handleWalletConnected = (walletId: string) => {
    setConnectedWallet(walletId);
    
    // Automatically proceed to next step after wallet connection
    setTimeout(onNext, 500);
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
      setConnectedWallet(null);
      
      toast({
        title: "Wallet Disconnected",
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

  return (
    <div>
      {!connected ? (
        <>
          <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-start">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
            <p className="text-sm">
              You'll need a Solana wallet to create a token. Connect an existing wallet or create a new one to continue.
            </p>
          </div>
          
          <div className="text-center">
            <div className="inline-block mb-6">
              <WalletConnect onConnect={handleWalletConnected} />
            </div>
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
                You're connected with {wallet?.adapter.name}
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
