
import { Connection, PublicKey } from '@solana/web3.js';
import { Metaplex, walletAdapterIdentity, bundlrStorage } from '@metaplex-foundation/js';
import { TokenMetadata } from '@/types/metadata';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';

// Create a function to get a Metaplex instance
export const getMetaplex = (connection: Connection, wallet: any) => {
  return Metaplex.make(connection)
    .use(walletAdapterIdentity(wallet))
    .use(bundlrStorage({
      address: 'https://devnet.bundlr.network', 
      providerUrl: 'https://api.devnet.solana.com',
      timeout: 60000,
    }));
};

// Upload metadata to Arweave via Metaplex
export const uploadMetadata = async (
  connection: Connection,
  wallet: any,
  metadata: TokenMetadata
): Promise<string> => {
  try {
    const metaplex = getMetaplex(connection, wallet);
    
    const { uri } = await metaplex.nfts().uploadMetadata({
      name: metadata.name,
      symbol: metadata.symbol,
      description: metadata.description,
      image: metadata.image,
      attributes: metadata.attributes,
      ...(metadata.properties && { properties: metadata.properties }),
      ...(metadata.collection && { collection: metadata.collection }),
      ...(metadata.links?.website && { external_url: metadata.links.website }),
      ...(metadata.links && { 
        properties: {
          ...metadata.properties,
          links: metadata.links,
        } 
      }),
    });
    
    console.log('Metadata uploaded successfully:', uri);
    return uri;
  } catch (error) {
    console.error('Error uploading metadata:', error);
    throw error;
  }
};

// Create on-chain metadata for a token
export const createTokenMetadata = async (
  connection: Connection,
  wallet: any,
  mintAddress: string,
  uri: string,
  name: string,
  symbol: string,
  sellerFeeBasisPoints: number = 0
): Promise<string> => {
  try {
    const metaplex = getMetaplex(connection, wallet);
    const mint = new PublicKey(mintAddress);
    
    const { nft } = await metaplex.nfts().create({
      uri,
      name,
      sellerFeeBasisPoints,
      symbol,
      tokenStandard: 'fungible',
      mintAddress: mint,
    });
    
    console.log('Token metadata created on-chain:', nft.address.toString());
    return nft.address.toString();
  } catch (error) {
    console.error('Error creating token metadata:', error);
    throw error;
  }
};

// Fetch token metadata
export const fetchTokenMetadata = async (
  connection: Connection,
  mintAddress: string
): Promise<TokenMetadata | null> => {
  try {
    const metaplex = Metaplex.make(connection);
    const mint = new PublicKey(mintAddress);
    
    const nft = await metaplex.nfts().findByMint({ mintAddress: mint });
    
    if (!nft) {
      return null;
    }
    
    const metadata: TokenMetadata = {
      name: nft.name,
      symbol: nft.symbol || '',
      description: nft.json?.description,
      image: nft.json?.image,
      uri: nft.uri,
      sellerFeeBasisPoints: nft.sellerFeeBasisPoints,
      creators: nft.creators?.map(creator => ({
        address: creator.address.toString(),
        share: creator.share,
        verified: creator.verified,
      })),
      attributes: nft.json?.attributes,
      properties: nft.json?.properties,
      links: {
        website: nft.json?.external_url,
        ...(nft.json?.properties?.links || {}),
      },
    };
    
    return metadata;
  } catch (error) {
    console.error('Error fetching token metadata:', error);
    return null;
  }
};
