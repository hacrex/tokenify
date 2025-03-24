
export interface TokenParams {
  name: string;
  symbol: string;
  supply: string;
  decimals: number;
  description?: string;
  logo?: string | null;
  website?: string;
  socials?: {
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
  };
}

export interface TokenMetadataFormData {
  name: string;
  symbol: string;
  description: string;
  image?: string;
  website?: string;
  twitter?: string;
  telegram?: string;
  discord?: string;
}
