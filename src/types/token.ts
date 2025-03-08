
export type TokenParams = {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  website?: string;
  description?: string;
  logo?: string | null;
  authorities?: {
    freeze: boolean;
    mint: boolean;
    update: boolean;
  };
  socials?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
  };
  creatorInfo?: {
    name?: string;
  };
};

export type WizardStepProps = {
  onNext: () => void;
  onBack: () => void;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  tokenParams: TokenParams;
  connectedWallet: string | null;
  setConnectedWallet: (wallet: string | null) => void;
};
