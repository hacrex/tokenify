
import React from 'react';

interface WalletInfoProps {
  connectedWallet: string | null;
}

const WalletInfo: React.FC<WalletInfoProps> = ({ connectedWallet }) => {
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

export default WalletInfo;
