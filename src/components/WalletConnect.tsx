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
    toggleDropdown,
    handleDisconnect
  } = useWalletConnection(onConnect);

  return (
    <div ref={dropdownRef} className="relative">
      {connected ? (
        <div>
          <WalletStatus
            walletName={wallet?.adapter.name || ''}
            walletIcon={wallet?.adapter.icon}
            shortenedAddress={shortenedAddress}
            isDropdownOpen={isDropdownOpen}
            onClick={toggleDropdown}
          />
          
<<<<<<< HEAD
          {isDropdownOpen && walletAddress && (
            <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-popover border border-border z-50">
              <WalletDropdown 
                walletAddress={walletAddress}
                onDisconnect={handleDisconnect}
              />
            </div>
          )}
        </div>
=======
          {walletAddress && <WalletDropdown />}
        </>
>>>>>>> 5deb623c4b73e808a410912c9b5625fcc4636ab9
      ) : (
        <WalletButton onClick={handleConnectClick} />
      )}
    </div>
  );
};

export default WalletConnect;