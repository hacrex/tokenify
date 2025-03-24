
export interface TokenMetadata {
  name: string;
  symbol: string;
  description?: string;
  image?: string;
  uri?: string;
  sellerFeeBasisPoints?: number;
  creators?: {
    address: string;
    share: number;
    verified?: boolean;
  }[];
  collection?: {
    name?: string;
    family?: string;
  };
  attributes?: {
    trait_type: string;
    value: string;  // Changed from string | number to just string to match Metaplex expectations
  }[];
  properties?: {
    files?: {
      uri: string;
      type: string;
      cdn?: boolean;
    }[];
    category?: string;
    [key: string]: any;
  };
  links?: {
    website?: string;
    twitter?: string;
    telegram?: string;
    discord?: string;
    medium?: string;
    [key: string]: string | undefined;
  };
}
