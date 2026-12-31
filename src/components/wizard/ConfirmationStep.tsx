
import React from 'react';
import { WizardStepProps } from '@/components/TokenCreationWizard';
import { CheckCircle2, ExternalLink, Copy, Share, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { getExplorerUrl, getNetworkDisplayName } from '@/utils/network';

interface ConfirmationStepProps extends WizardStepProps {
  txnHash: string | null;
  mintAddress?: string | null;
  transactionStatus?: 'pending' | 'success' | 'error' | null;
  metadataStatus?: 'pending' | 'success' | 'error' | null;
  errorMessage?: string | null;
  onRetry?: () => void;
}

const ConfirmationStep: React.FC<ConfirmationStepProps> = ({
  tokenParams,
  txnHash,
  mintAddress,
  transactionStatus,
  metadataStatus,
  errorMessage,
  onRetry,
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
  
  // Never claim success before the chain confirms
  if (transactionStatus === 'pending' || transactionStatus === null) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center" role="status" aria-live="polite">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <h3 className="text-xl font-semibold mb-2">
          {metadataStatus === 'pending' ? 'Uploading your logo and metadata...' : 'Waiting for confirmation...'}
        </h3>
        <p className="text-muted-foreground max-w-md">
          {metadataStatus === 'pending'
            ? 'This takes a few seconds. Your wallet will ask you to approve the transaction next.'
            : 'Approve the transaction in your wallet, then wait for the network to confirm it. Please keep this tab open.'}
        </p>
      </div>
    );
  }

  if (transactionStatus === 'error') {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center" role="alert">
        <div className="w-16 h-16 rounded-full bg-destructive/15 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        <h3 className="text-2xl font-bold mb-2">Token was not created</h3>
        <p className="text-muted-foreground max-w-md mb-6">
          {errorMessage || 'Something went wrong. Nothing was created.'}
        </p>
        {onRetry && (
          <Button onClick={onRetry} className="px-8">
            Back to review
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center justify-center mb-8"
      >
        <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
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
                  <CheckCircle2 className="w-4 h-4 text-success" />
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
                <CheckCircle2 className="w-4 h-4 text-success" />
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
      
      {mintAddress && (
        <div className="glass mb-6 rounded-2xl p-4">
          <p className="mb-2 font-display font-extrabold">Next steps</p>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            <li><Link className="text-primary underline underline-offset-2" to={`/launch/${mintAddress}`}>Follow the launch guide</Link></li>
            <li><Link className="text-primary underline underline-offset-2" to={`/token/${mintAddress}`}>View your safety report</Link></li>
            <li><a className="text-primary hover:underline" href="https://raydium.io/liquidity-pools/?tab=standard" target="_blank" rel="noopener noreferrer">Create a liquidity pool on Raydium</a></li>
            <li><Link className="text-primary hover:underline" to="/airdrop">Airdrop to your first holders</Link></li>
          </ul>
        </div>
      )}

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
                  ? `${window.location.origin}/token/${mintAddress}`
                  : (txnHash ? getExplorerUrl('tx', txnHash) : window.location.href),
              }).catch((error) => console.log('Error sharing', error));
            } else {
              copyTxnHash();
            }
          }}
        >
          <Share className="mr-2 w-4 h-4" />
          Share report link
        </Button>
        
        <Button className="flex-1" asChild>
          <Link to={mintAddress ? `/token/${mintAddress}` : '/token'}>
            Manage Token
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default ConfirmationStep;
