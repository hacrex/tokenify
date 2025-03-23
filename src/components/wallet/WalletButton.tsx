
import React from 'react';
import { Button } from '@/components/ui/button';
import { Wallet } from 'lucide-react';

interface WalletButtonProps {
  onClick: () => void;
}

const WalletButton: React.FC<WalletButtonProps> = ({ onClick }) => {
  return (
    <Button onClick={onClick} className="relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 transition-all duration-300 mx-0 py-0 rounded-sm font-semibold text-xs text-center my-[8px] px-[4px]">
      <span className="mr-2 my-0 font-normal">
        <Wallet className="w-4 h-4 text-white" />
      </span>
      <span className="text-white">Connect Wallet</span>
    </Button>
  );
};

export default WalletButton;
