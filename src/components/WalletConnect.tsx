
import React from 'react';
import { useWalletConnection } from '@/hooks/use-wallet-connection';
import WalletButton from '@/components/wallet/WalletButton';
import WalletStatus from '@/components/wallet/WalletStatus';
import WalletDropdown from '@/components/wallet/WalletDropdown';

interface WalletConnectProps {
  onConnect?: (walletId: string) => void;
}

const WalletConnect: React.FC<WalletConnectProps> = ({ onConnect }) => {
  const {
    isDropdownOpen,
    dropdownRef,
    walletAddress,
    shortenedAddress,
    connected,
    wallet,
    handleConnectClick,
    toggleDropdown
  } = useWalletConnection(onConnect);

  return (
    <div ref={dropdownRef} className="relative z-10 px-0">
      {connected ? (
        <>
          <WalletStatus
            walletName={wallet?.adapter.name || ''}
            walletIcon={wallet?.adapter.icon}
            shortenedAddress={shortenedAddress}
            isDropdownOpen={isDropdownOpen}
            onClick={toggleDropdown}
          />
          
          {walletAddress && (
            <WalletDropdown
              isOpen={isDropdownOpen}
              onClose={() => toggleDropdown()}
              walletAddress={walletAddress}
            />
          )}
        </>
      ) : (
        <WalletButton onClick={handleConnectClick} />
      )}
    </div>
  );
};

export default WalletConnect;
