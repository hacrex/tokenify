
import React from 'react';

interface WalletSectionProps {
  connectedWallet: string | null;
}

export const WalletSection: React.FC<WalletSectionProps> = ({ connectedWallet }) => {
  return (
    <div>
      <h3 className="font-medium mb-2">Connected Wallet</h3>
      <p className="text-sm">
        {connectedWallet === 'phantom' && '🌗 Phantom Wallet'}
        {connectedWallet === 'solflare' && '🔆 Solflare Wallet'}
        {connectedWallet === 'backpack' && '🎒 Backpack Wallet'}
      </p>
    </div>
  );
};
