import React from 'react';
import { Button } from '@/components/ui/button';

interface WalletButtonProps {
  onClick: () => void;
}

const WalletButton: React.FC<WalletButtonProps> = ({ onClick }) => (
  <Button onClick={onClick} size="sm">
    Connect wallet
  </Button>
);

export default WalletButton;
