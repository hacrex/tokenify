
import React from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Clock, ExternalLink, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StatusDisplayProps {
  status: 'pending' | 'success' | 'error';
  txHash?: string;
  mintAddress?: string;
  onRetry?: () => void;
}

const StatusDisplay: React.FC<StatusDisplayProps> = ({ 
  status, 
  txHash, 
  mintAddress, 
  onRetry 
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          {status === 'pending' && (
            <>
              <Clock className="mr-2 h-5 w-5 text-yellow-500" />
              Transaction in Progress
            </>
          )}
          {status === 'success' && (
            <>
              <CheckCircle className="mr-2 h-5 w-5 text-green-500" />
              Transaction Successful
            </>
          )}
          {status === 'error' && (
            <>
              <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
              Transaction Failed
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {status === 'pending' && (
          <p>Your token is being created. This may take a few moments...</p>
        )}
        
        {status === 'success' && mintAddress && (
          <div className="space-y-2">
            <p className="font-medium">Your token has been created!</p>
            
            <div>
              <p className="text-sm text-muted-foreground">Mint Address:</p>
              <p className="font-mono text-sm break-all">{mintAddress}</p>
            </div>
            
            {txHash && (
              <div>
                <p className="text-sm text-muted-foreground">Transaction Hash:</p>
                <p className="font-mono text-sm break-all">{txHash}</p>
              </div>
            )}
          </div>
        )}
        
        {status === 'error' && (
          <p>There was an error creating your token. Please check your wallet balance and try again.</p>
        )}
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        {status === 'success' && txHash && (
          <Button 
            variant="outline" 
            onClick={() => window.open(`https://explorer.solana.com/tx/${txHash}`, '_blank')}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            View on Explorer
          </Button>
        )}
        
        {status === 'success' && mintAddress && (
          <Button 
            variant="outline" 
            onClick={() => window.open(`https://explorer.solana.com/address/${mintAddress}`, '_blank')}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            View Token
          </Button>
        )}
        
        {status === 'error' && onRetry && (
          <Button onClick={onRetry}>Try Again</Button>
        )}
      </CardFooter>
    </Card>
  );
};

export default StatusDisplay;
