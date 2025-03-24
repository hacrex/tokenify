
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { Metaplex, keypairIdentity, walletAdapterIdentity, bundlrStorage } from '@metaplex-foundation/js';
import { TokenMetadata } from './src/types/metadata';

export class MetaplexMetadata {
  private metaplex: Metaplex;

  constructor(
    connection: Connection,
    wallet: any
  ) {
    // Initialize Metaplex with the wallet adapter
    this.metaplex = Metaplex.make(connection)
      .use(walletAdapterIdentity(wallet)) // For wallet adapter interface
      .use(bundlrStorage({
        address: 'https://devnet.bundlr.network',
        providerUrl: 'https://api.devnet.solana.com',
        timeout: 60000,
      }));
  }

  async createMetadata(
    mintAddress: string, 
    metadata: TokenMetadata
  ): Promise<string> {
    try {
      const mint = new PublicKey(mintAddress);
      
      // Convert attribute values to strings to match Metaplex expectations
      const preparedAttributes = metadata.attributes?.map(attr => ({
        trait_type: attr.trait_type,
        value: String(attr.value) // Convert to string
      }));
      
      // Upload metadata to Arweave
      const { uri } = await this.metaplex.nfts().uploadMetadata({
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
      
      // Create on-chain metadata
      const result = await this.metaplex.nfts().create({
        uri,
        name: metadata.name,
        sellerFeeBasisPoints: metadata.sellerFeeBasisPoints || 0,
        symbol: metadata.symbol,
        useExistingMint: mint, // Use useExistingMint instead of mintAddress
      });
      
      // Extract metadata address (handle different output structures)
      const metadataAddress = result.nft?.address.toString() || 
                             result.sft?.address.toString() || 
                             result.address?.toString() ||
                             (result as any).metadata?.address.toString() ||
                             '';
                             
      return uri;
    } catch (error) {
      console.error('Error creating metadata:', error);
      throw error;
    }
  }

  async fetchMetadata(mintAddress: string): Promise<TokenMetadata | null> {
    try {
      const mint = new PublicKey(mintAddress);
      const nft = await this.metaplex.nfts().findByMint({ mintAddress: mint });
      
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
        })) || [],
        // Convert attributes to our expected format
        attributes: nft.json?.attributes?.map(attr => ({
          trait_type: attr.trait_type || '',
          value: String(attr.value || '')
        })),
        // Convert properties to our expected format
        properties: {
          ...(nft.json?.properties || {}),
          files: nft.json?.properties?.files?.map(file => ({
            uri: file.uri || '',
            type: file.type || 'image/png',
            cdn: file.cdn === true
          })) || [],
        },
      };
      
      // Handle links properly
      if (nft.json?.external_url) {
        metadata.links = { website: nft.json.external_url };
      }
      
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
  }
  
  async updateMetadata(
    mintAddress: string, 
    metadata: Partial<TokenMetadata>
  ): Promise<string | null> {
    try {
      const mint = new PublicKey(mintAddress);
      const nft = await this.metaplex.nfts().findByMint({ mintAddress: mint });
      
      if (!nft) {
        throw new Error('NFT not found');
      }
      
      // Convert any attribute values to strings
      const preparedAttributes = metadata.attributes?.map(attr => ({
        trait_type: attr.trait_type,
        value: String(attr.value)
      }));
      
      // Upload new metadata
      const { uri } = await this.metaplex.nfts().uploadMetadata({
        ...nft.json,
        name: metadata.name || nft.name,
        symbol: metadata.symbol || nft.symbol,
        description: metadata.description || nft.json?.description,
        image: metadata.image || nft.json?.image,
        attributes: preparedAttributes || nft.json?.attributes,
        properties: metadata.properties || nft.json?.properties,
        collection: metadata.collection || nft.json?.collection,
        ...(metadata.links?.website && { external_url: metadata.links.website }),
      });
      
      // Update on-chain metadata
      const updateResult = await this.metaplex.nfts().update({
        nftOrSft: nft,
        name: metadata.name || nft.name,
        symbol: metadata.symbol || nft.symbol,
        uri,
        sellerFeeBasisPoints: metadata.sellerFeeBasisPoints || nft.sellerFeeBasisPoints,
      });
      
      return uri;
    } catch (error) {
      console.error('Error updating metadata:', error);
      return null;
    }
  }
}
