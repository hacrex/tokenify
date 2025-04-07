import { useState, useEffect, useMemo, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useToast } from '@/hooks/use-toast';

export function useWalletConnection(onConnect?: (walletId: string) => void) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { wallet, publicKey, disconnect, connected } = useWallet();
  const { setVisible } = useWalletModal();

  const walletAddress = useMemo(() => publicKey?.toBase58() || null, [publicKey]);
  const shortenedAddress = useMemo(() => 
    walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : '', 
    [walletAddress]
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isDropdownOpen]);

  useEffect(() => {
    if (connected && wallet && onConnect) {
      onConnect(wallet.adapter.name);
      toast({
        title: "Wallet Connected",
        description: `Successfully connected to ${wallet.adapter.name}`,
      });
    }
  }, [connected, wallet, onConnect, toast]);

  const handleConnectClick = () => {
    try {
      setVisible(true);
    } catch (error) {
      console.error('Error showing wallet modal:', error);
      toast({
        title: "Connection Error",
        description: "Failed to open wallet connection modal",
        variant: "destructive"
      });
    }
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
      toast({
        title: "Wallet Disconnected",
        description: "Successfully disconnected wallet",
      });
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      toast({
        title: "Disconnect Error",
        description: "Failed to disconnect wallet",
        variant: "destructive"
      });
    }
  };

  return {
    isDropdownOpen,
    setIsDropdownOpen,
    dropdownRef,
    walletAddress,
    shortenedAddress,
    connected,
    wallet,
    handleConnectClick,
    toggleDropdown,
    handleDisconnect
  };
}