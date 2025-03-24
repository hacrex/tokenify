
import { Connection, PublicKey, Keypair } from '@solana/web3.js';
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
    
    // Convert any numeric attribute values to strings to match Metaplex expectations
    const preparedAttributes = metadata.attributes?.map(attr => ({
      trait_type: attr.trait_type,
      value: String(attr.value) // Convert any numeric values to strings
    }));
    
    const { uri } = await metaplex.nfts().uploadMetadata({
      name: metadata.name,
      symbol: metadata.symbol,
      description: metadata.description,
      image: metadata.image,
      attributes: preparedAttributes,
      properties: metadata.properties,
      collection: metadata.collection,
      ...(metadata.links?.website && { external_url: metadata.links.website }),
      ...(metadata.links && { 
        properties: {
          ...(metadata.properties || {}),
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
    
    // We need to find by mint first and then update, rather than using useNewMint directly
    const { nft } = await metaplex.nfts().findByMint({ mintAddress: mint }).then(nft => {
      // If NFT exists, update it
      if (nft) {
        return metaplex.nfts().update({
          nftOrSft: nft,
          name,
          symbol,
          uri,
          sellerFeeBasisPoints
        });
      } else {
        // For a new NFT, we'd normally use createV2, but since we don't have a Signer for the mint,
        // we'll use a different approach that works with just a PublicKey
        return metaplex.nfts().createV3({
          uri,
          name,
          sellerFeeBasisPoints,
          symbol,
          mintAuthority: wallet,
          tokenStandard: 0, // Fungible
          decimals: 9, // Default for fungible tokens
        });
      }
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
    
    // Properly transform the nft data to match our TokenMetadata type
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
      // Ensure attributes have the right format
      attributes: nft.json?.attributes?.map(attr => ({
        trait_type: attr.trait_type || '',
        value: String(attr.value || '') // Ensure value is a string
      })),
      // Ensure properties object has the right structure
      properties: {
        ...(nft.json?.properties || {}),
        files: nft.json?.properties?.files?.map(file => ({
          uri: file.uri || '',
          type: file.type || 'image/png',
          cdn: file.cdn === true // Ensure cdn is boolean
        })) || [],
      },
      // Extract links
      links: nft.json?.external_url ? { website: nft.json.external_url } : undefined,
    };
    
    // Add any other links that might be in properties.links
    if (nft.json?.properties?.links && typeof nft.json.properties.links === 'object') {
      metadata.links = {
        ...metadata.links,
        ...nft.json.properties.links
      };
    }
    
    return metadata;
  } catch (error) {
    console.error('Error fetching token metadata:', error);
    return null;
  }
};
