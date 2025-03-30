
import { ReactNode } from 'react';

export interface TokenParams {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  description?: string;
  logo?: string | null;
  website?: string;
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

// Add new subscription plan types for SaaS functionality
export enum SubscriptionPlan {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise'
}

export interface PlanFeature {
  name: string;
  included: boolean;
  limit?: number;
  description?: string;
}

export interface SubscriptionPlanDetails {
  id: SubscriptionPlan;
  name: string;
  price: number;
  period: 'month' | 'year';
  description: string;
  features: PlanFeature[];
  tokenAllowance: number;
  highlighted?: boolean;
}
