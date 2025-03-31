
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { TokenParams } from '@/types/token';

interface TransactionWarningProps {
  tokenParams?: TokenParams;
}

const TransactionWarning: React.FC<TransactionWarningProps> = ({ tokenParams }) => {
  const calculateFee = () => {
    if (!tokenParams) return 0;
    
    let fee = 0;
    // Base fee for token creation
    fee += 0.001;
    
    // Authority revocation fees
    if (!tokenParams.authorities?.freeze) fee += 0.1;
    if (!tokenParams.authorities?.mint) fee += 0.1;
    if (!tokenParams.authorities?.update) fee += 0.1;
    
    return fee.toFixed(3);
  };
  
  const feeAmount = calculateFee();
  // Convert the fee to a string to ensure type safety
  const feeString = feeAmount.toString();

  return (
    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start">
      <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
      <div>
        <p className="font-medium">Important: Transaction Fee Required</p>
        <p className="text-sm text-muted-foreground">
          Creating a token on Solana requires a small network fee (paid in SOL) from your connected wallet.
          {parseFloat(feeString) > 0.001 && (
            <> Plus an additional {feeString} SOL for authority revocation.</>
          )}
        </p>
        {parseFloat(feeString) > 0.001 && (
          <p className="text-xs mt-1 text-muted-foreground">
            Authority revocation fees are sent to: nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3
          </p>
        )}
      </div>
    </div>
  );
};

export default TransactionWarning;
