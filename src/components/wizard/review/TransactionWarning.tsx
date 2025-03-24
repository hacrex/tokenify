
import React from 'react';
import { AlertTriangle } from 'lucide-react';

const TransactionWarning: React.FC = () => {
  return (
    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start">
      <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
      <div>
        <p className="font-medium">Important: Transaction Fee Required</p>
        <p className="text-sm text-muted-foreground">
          Creating a token on Solana requires a small network fee (paid in SOL) from your connected wallet.
        </p>
      </div>
    </div>
  );
};

export default TransactionWarning;
