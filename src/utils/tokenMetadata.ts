
import { Connection, PublicKey } from '@solana/web3.js';
import { Metaplex, walletAdapterIdentity, bundlrStorage, keypairIdentity } from '@metaplex-foundation/js';
import { TokenMetadata } from '@/types/metadata';

// Create a function to get a Metaplex instance with proper configuration
export const getMetaplex = (connection: Connection, wallet: any) => {
  return Metaplex.make(connection)
    .use(walletAdapterIdentity(wallet))
    .use(bundlrStorage({
      address: 'https://devnet.bundlr.network', 
      providerUrl: 'https://api.devnet.solana.com',
      timeout: 120000, // Increased timeout for better reliability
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
    
    // Use alternative method if wallet adapter doesn't support signTransaction
    try {
      // Try to detect if wallet adapter supports signTransaction
      if (wallet.signTransaction === undefined) {
        throw new Error('Wallet adapter does not support signTransaction');
      }
      
      // Convert any numeric attribute values to strings to match Metaplex expectations
      const preparedAttributes = metadata.attributes?.map(attr => ({
        trait_type: attr.trait_type,
        value: String(attr.value) // Ensure value is a string
      }));
      
      // Prepare the metadata upload object
      const metadataToUpload: any = {
        name: metadata.name,
        symbol: metadata.symbol,
        description: metadata.description || '',
        attributes: preparedAttributes || [],
      };
      
      // Only add image if it exists
      if (metadata.image) {
        metadataToUpload.image = metadata.image;
      }
      
      // Add collection if it exists
      if (metadata.collection) {
        metadataToUpload.collection = metadata.collection;
      }
      
      // Add properties if they exist
      if (metadata.properties && Object.keys(metadata.properties).length > 0) {
        metadataToUpload.properties = metadata.properties;
      }
      
      // Handle external URL and social links correctly
      if (metadata.links?.website) {
        metadataToUpload.external_url = metadata.links.website;
      }
      
      // Add other social links as properties if they exist
      if (metadata.links && Object.keys(metadata.links).length > 0) {
        if (!metadataToUpload.properties) {
          metadataToUpload.properties = {};
        }
        
        if (!metadataToUpload.properties.links) {
          metadataToUpload.properties.links = {};
        }
        
        Object.keys(metadata.links).forEach(key => {
          if (key !== 'website' && metadata.links?.[key]) {
            metadataToUpload.properties.links[key] = metadata.links[key];
          }
        });
      }
      
      // Upload the metadata to Arweave
      console.log('Uploading metadata to Arweave:', metadataToUpload);
      const { uri } = await metaplex.nfts().uploadMetadata(metadataToUpload);
      console.log('Metadata uploaded successfully with URI:', uri);
      
      return uri;
    } catch (bundlrError) {
      console.log('Error with Bundlr upload, falling back to JSON metadata:', bundlrError);
      
      // If Bundlr upload fails, construct a data URI as fallback
      const serializedMetadata = JSON.stringify({
        name: metadata.name,
        symbol: metadata.symbol,
        description: metadata.description || '',
        image: metadata.image || null,
        attributes: metadata.attributes || [],
        properties: metadata.properties || {},
        external_url: metadata.links?.website,
      });
      
      // Create a data URI that works for basic token metadata
      const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(serializedMetadata)}`;
      console.log('Created fallback data URI for metadata');
      return dataUri;
    }
  } catch (error) {
    console.error('Error uploading metadata:', error);
    throw error;
  }
};

// Remaining functions that don't involve direct Bundlr interactions
// Create on-chain metadata for a token with improved error handling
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
    console.log('Creating token metadata with:', { mintAddress, name, symbol, uri });
    const metaplex = getMetaplex(connection, wallet);
    const mint = new PublicKey(mintAddress);
    
    // Check if the metadata already exists
    let nftResult;
    try {
      nftResult = await metaplex.nfts().findByMint({ mintAddress: mint });
      console.log('Found existing metadata for mint:', mintAddress);
    } catch (e) {
      console.log('No existing metadata found, will create new metadata');
      nftResult = null;
    }
    
    let nftAddress: string = '';
    
    if (nftResult) {
      // If NFT exists, update it
      console.log('Updating existing metadata for mint:', mintAddress);
      try {
        const updateResult = await metaplex.nfts().update({
          nftOrSft: nftResult,
          name,
          symbol,
          uri,
          sellerFeeBasisPoints
        });
        
        // Access the address with type safety
        nftAddress = ((updateResult as any).metadata?.address?.toString()) || 
                    ((updateResult as any).nft?.address?.toString()) || 
                    ((updateResult as any).address?.toString()) || '';
                    
        console.log('Updated metadata at address:', nftAddress);
      } catch (error) {
        console.error('Error updating metadata, will try to create new:', error);
        nftResult = null; // Force creation path
      }
    }
    
    if (!nftResult) {
      // For a new NFT, create with proper data
      console.log('Creating new metadata for mint:', mintAddress);
      try {
        const createResult = await metaplex.nfts().create({
          uri,
          name,
          sellerFeeBasisPoints,
          symbol,
          useExistingMint: mint, // This is the correct way to use an existing mint
          tokenStandard: 1, // Fungible Token
          isCollection: false,
        });
        
        // Extract the result address
        nftAddress = ((createResult as any).metadata?.address?.toString()) || 
                    ((createResult as any).nft?.address?.toString()) || 
                    ((createResult as any).address?.toString()) || '';
                    
        console.log('Created new metadata at address:', nftAddress);
      } catch (createError) {
        console.error('Error creating metadata:', createError);
        throw createError;
      }
    }
    
    return nftAddress;
  } catch (error) {
    console.error('Error in createTokenMetadata:', error);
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
    
    // Transform the fetched metadata to match our TokenMetadata type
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
    console.error('Error fetching metadata:', error);
    return null;
  }
};
