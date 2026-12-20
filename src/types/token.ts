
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
  /** 'spl' (classic, default) or 'token2022' (extensions, on-chain metadata) */
  standard?: 'spl' | 'token2022';
  transferFee?: {
    /** 100 = 1% */
    basisPoints: number;
    /** whole tokens; blank means no cap */
    maxFee?: string;
    /** revoke the creator's ability to change the fee later */
    lockConfig?: boolean;
  };
  nonTransferable?: boolean;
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
