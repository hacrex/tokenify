
import { ReactNode } from 'react';
import type { PriorityLevel } from '@/utils/token/priorityFee';

export interface TokenParams {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  description?: string;
  logo?: string | null;
  website?: string;
  metadataUri?: string;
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
  priorityFee?: PriorityLevel;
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
