
import { TokenParams } from '@/types/token';

// Define the initial state for the token wizard
export const initialTokenState = {
  currentStep: 0,
  tokenParams: {
    name: '',
    symbol: '',
    description: '',
    supply: '1000000',
    decimals: 9,
    logo: null,
    website: '',
    mintable: true, // Default to true (can be minted more)
    socials: {
      twitter: '',
      telegram: '',
      discord: '',
      medium: '',
    },
    authorities: {
      freeze: true,
      mint: true,
      update: true,
    },
  } as TokenParams,
  connectedWallet: null,
};
