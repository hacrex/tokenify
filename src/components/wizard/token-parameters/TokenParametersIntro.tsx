
import React from 'react';
import { InfoIcon } from 'lucide-react';

const TokenParametersIntro: React.FC = () => {
  return (
    <div className="bg-muted/50 rounded-lg p-4 mb-6 flex items-start gap-3">
      <InfoIcon className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-sm">
          Configure your token's basic parameters. Set the name, symbol, supply and other properties 
          that define your token on the Solana blockchain. You'll be able to review before final submission.
        </p>
      </div>
    </div>
  );
};

export default TokenParametersIntro;
