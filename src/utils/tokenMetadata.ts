
import { Connection, PublicKey, Keypair } from '@solana/web3.js';
import { Metaplex, walletAdapterIdentity, bundlrStorage } from '@metaplex-foundation/js';
import { TokenMetadata } from '@/types/metadata';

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
      value: String(attr.value) // Convert to string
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
    const nftResult = await metaplex.nfts().findByMint({ mintAddress: mint }).catch(() => null);
    
    let nftAddress: string = '';
    
    if (nftResult) {
      // If NFT exists, update it
      const updateResult = await metaplex.nfts().update({
        nftOrSft: nftResult,
        name,
        symbol,
        uri,
        sellerFeeBasisPoints
      });
      
      // Access the address - adapt to various possible output structures
      nftAddress = updateResult.nft?.address.toString() || 
                  updateResult.sft?.address.toString() || 
                  updateResult.address?.toString() ||
                  (updateResult as any).metadata?.address.toString() ||
                  '';
    } else {
      // For a new NFT, use the available create method
      const createResult = await metaplex.nfts().create({
        uri,
        name,
        sellerFeeBasisPoints,
        symbol,
        // Use the existing mint address
        useExistingMint: mint,
      });
      
      // Extract the result address - adapt to various possible output structures
      nftAddress = createResult.nft?.address.toString() || 
                  createResult.sft?.address.toString() || 
                  createResult.address?.toString() ||
                  (createResult as any).metadata?.address.toString() ||
                  '';
    }
    
    console.log('Token metadata created on-chain:', nftAddress);
    return nftAddress;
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
