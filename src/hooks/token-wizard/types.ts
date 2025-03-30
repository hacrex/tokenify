
import { TokenParams } from '@/types/token';

/**
 * State for the token wizard
 */
export interface TokenWizardState {
  currentStep: number;
  touched: Record<string, boolean>;
  completedStep: number;
  loading: boolean;
  connected: boolean;
  processing: boolean;
  success: boolean;
  error: string | null;
  tokenParams: TokenParams;
  txHash: string | null;
  tokenAddress: string | null;
  metadataUrl: string | null;
}

/**
 * Initial state for the token wizard
 */
export const initialTokenState: TokenWizardState = {
  currentStep: 0,
  touched: {},
  completedStep: -1,
  loading: false,
  connected: false,
  processing: false,
  success: false,
  error: null,
  tokenParams: {
    name: '',
    symbol: '',
    supply: '1000000000',
    decimals: 9,
    description: '',
    logo: null,
    website: '',
    authorities: {
      freeze: false,
      mint: false,
      update: false,
    },
    socials: {
      twitter: '',
      telegram: '',
      discord: '',
      medium: '',
    },
    creator: '',
    creatorShare: 0,
  },
  txHash: null,
  tokenAddress: null,
  metadataUrl: null
};
