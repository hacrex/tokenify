
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { TokenParams } from '@/types/token';
import { APPROX_RENT_AND_NETWORK_SOL, getFeeBreakdown } from '@/utils/token/feeCalculation';
import { estimatePriorityFeeSol } from '@/utils/token/priorityFee';

interface TransactionWarningProps {
  tokenParams?: TokenParams;
}

const TransactionWarning: React.FC<TransactionWarningProps> = ({ tokenParams }) => {
  const fees = getFeeBreakdown(tokenParams?.authorities);
  const priorityTip = estimatePriorityFeeSol(tokenParams?.priorityFee);

  return (
    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start">
      <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" />
      <div className="w-full">
        <p className="font-medium">Important: Transaction Fee Required</p>
        <p className="text-sm text-muted-foreground">
          Creating a token on Solana needs roughly {APPROX_RENT_AND_NETWORK_SOL} SOL for account rent and
          network fees. Your wallet shows the exact amount before you sign.
        </p>
        {priorityTip > 0 && (
          <p className="mt-2 text-sm flex justify-between">
            <span>Priority fee (estimate)</span>
            <span className="font-medium">{priorityTip.toFixed(5)} SOL</span>
          </p>
        )}
        {fees.lines.length > 0 && (
          <ul className="mt-2 text-sm space-y-1">
            {fees.lines.map((line) => (
              <li key={line.key} className="flex justify-between">
                <span>{line.label}</span>
                <span className="font-medium">{line.sol.toFixed(1)} SOL</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-yellow-500/30 pt-1 font-medium">
              <span>MemeByte fee total</span>
              <span>{fees.totalSol.toFixed(1)} SOL</span>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
};

export default TransactionWarning;
