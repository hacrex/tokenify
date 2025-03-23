
import React from 'react';
import { Button } from '@/components/ui/button';

interface CreateTokenButtonProps {
  onClick: () => void;
}

export const CreateTokenButton: React.FC<CreateTokenButtonProps> = ({ onClick }) => {
  return (
    <Button 
      onClick={onClick} 
      className="w-full bg-gradient-to-r from-primary to-secondary"
      size="lg"
    >
      Create My Token
    </Button>
  );
};
