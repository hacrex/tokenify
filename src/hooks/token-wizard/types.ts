
import { TokenParams } from '@/types/token';

export interface TokenCreationState {
  currentStep: number;
  connectedWallet: string | null;
  isSubmitting: boolean;
  txnHash: string | null;
  mintAddress: string | null;
  tokenParams: TokenParams;
  transactionStatus: 'pending' | 'success' | 'error' | null;
  metadataStatus: 'pending' | 'success' | 'error' | null;
}

export const initialTokenState: TokenCreationState = {
  currentStep: 0,
  connectedWallet: null,
  isSubmitting: false,
  txnHash: null,
  mintAddress: null,
  tokenParams: {
    name: '',
    symbol: '',
    supply: '1000000000',
    decimals: 9,
    website: '',
    description: '',
    logo: null,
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
    creatorInfo: {
      name: 'CoinLauncher',
    },
  },
  transactionStatus: null,
  metadataStatus: null,
};
