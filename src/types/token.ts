
import { ReactNode } from 'react';

export interface TokenParams {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  description?: string;
  logo?: string | null;
  website?: string;
  metadataUri?: string;
  mintable?: boolean; // Added this property
  authorities?: {
    freeze?: boolean;
    mint?: boolean;
    update?: boolean;
  };
  socials?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
  };
  creator?: string;
  creatorShare?: number;
}

export interface WizardStepProps {
  onNext: () => void;
  onBack: () => void;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  tokenParams: TokenParams;
  connectedWallet?: string;
  setConnectedWallet?: (wallet: string) => void;
}
