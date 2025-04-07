
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { CheckCircle2, ExternalLink, Copy, Share } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';

interface ConfirmationStepProps extends WizardStepProps {
  txnHash: string | null;
  mintAddress?: string | null;
}

const ConfirmationStep: React.FC<ConfirmationStepProps> = ({ 
  tokenParams,
  txnHash,
  mintAddress,
}) => {
  const { toast } = useToast();
  const [isCopied, setIsCopied] = React.useState(false);
  const [isMintCopied, setIsMintCopied] = React.useState(false);
  const networkName = getNetworkDisplayName();
  
  const formatLargeNumber = (value: string | number): string => {
    const num = Number(value);
    if (isNaN(num)) return "0";
    
    if (num >= 1_000_000_000) {
      return (num / 1_000_000_000).toFixed(1) + 'B';
    } else if (num >= 1_000_000) {
      return (num / 1_000_000).toFixed(1) + 'M';
    } else if (num >= 1_000) {
      return (num / 1_000).toFixed(1) + 'K';
    }
    
    return num.toLocaleString();
  };
  
  const copyTxnHash = () => {
    if (txnHash) {
      navigator.clipboard.writeText(txnHash);
      setIsCopied(true);
      
      toast({
        title: "Copied to clipboard",
        description: "Transaction hash copied to clipboard",
      });
      
      setTimeout(() => setIsCopied(false), 2000);
    }
  };
  
  const copyMintAddress = () => {
    if (mintAddress) {
      navigator.clipboard.writeText(mintAddress);
      setIsMintCopied(true);
      
      toast({
        title: "Copied to clipboard",
        description: "Token mint address copied to clipboard",
      });
      
      setTimeout(() => setIsMintCopied(false), 2000);
    }
  };
  
  const viewOnExplorer = () => {
    if (txnHash) {
      const explorerUrl = getExplorerUrl('tx', txnHash);
      window.open(explorerUrl, '_blank');
    }
  };
  
  const viewTokenOnExplorer = () => {
    if (mintAddress) {
      const explorerUrl = getExplorerUrl('address', mintAddress);
      window.open(explorerUrl, '_blank');
    }
  };
  
  return (
    <div>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center justify-center mb-8"
      >
        <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-500" />
        </div>
        <h3 className="text-2xl font-bold mb-2 text-center">Token Created Successfully!</h3>
        <p className="text-muted-foreground text-center">
          Your token <span className="font-medium">{tokenParams.name} ({tokenParams.symbol})</span> has been created on {networkName} with a total supply of {formatLargeNumber(tokenParams.supply)}.
        </p>
      </motion.div>
      
      {mintAddress && (
        <div className="bg-muted/30 p-4 rounded-lg mb-6">
          <div className="text-sm text-muted-foreground mb-1">Token Mint Address</div>
          <div className="flex items-center justify-between">
            <div className="font-medium font-mono text-sm truncate">
              {mintAddress}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={copyMintAddress}
                className="p-1.5 rounded-md hover:bg-muted transition-colors"
                aria-label="Copy mint address"
              >
                {isMintCopied ? (
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={viewTokenOnExplorer}
                className="p-1.5 rounded-md hover:bg-muted transition-colors"
                aria-label="View on explorer"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="bg-muted/30 p-4 rounded-lg mb-6">
        <div className="text-sm text-muted-foreground mb-1">Transaction Hash</div>
        <div className="flex items-center justify-between">
          <div className="font-medium font-mono text-sm truncate">
            {txnHash}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={copyTxnHash}
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
              aria-label="Copy transaction hash"
            >
              {isCopied ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={viewOnExplorer}
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
              aria-label="View on explorer"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-muted/30 p-4 rounded-lg mb-8">
        <div className="text-sm text-muted-foreground mb-1">Token Information</div>
        <div className="grid gap-2">
          <div className="flex justify-between">
            <div className="text-sm">Name:</div>
            <div className="font-medium text-sm">{tokenParams.name}</div>
          </div>
          <div className="flex justify-between">
            <div className="text-sm">Symbol:</div>
            <div className="font-medium text-sm">{tokenParams.symbol}</div>
          </div>
          <div className="flex justify-between">
            <div className="text-sm">Total Supply:</div>
            <div className="font-medium text-sm">{formatLargeNumber(tokenParams.supply)}</div>
          </div>
          <div className="flex justify-between">
            <div className="text-sm">Decimals:</div>
            <div className="font-medium text-sm">{tokenParams.decimals}</div>
          </div>
          <div className="flex justify-between">
            <div className="text-sm">Network:</div>
            <div className="font-medium text-sm">{networkName}</div>
          </div>
        </div>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => {
            if (navigator.share) {
              navigator.share({
                title: `My ${tokenParams.name} Token`,
                text: `Check out my new token ${tokenParams.name} (${tokenParams.symbol}) on Solana ${networkName}!`,
                url: mintAddress 
                  ? getExplorerUrl('address', mintAddress)
                  : (txnHash ? getExplorerUrl('tx', txnHash) : window.location.href),
              }).catch((error) => console.log('Error sharing', error));
            } else {
              copyTxnHash();
            }
          }}
        >
          <Share className="mr-2 w-4 h-4" />
          Share
        </Button>
        
        <Button className="flex-1" asChild>
          <Link to="/dashboard">
            Manage Token
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default ConfirmationStep;
