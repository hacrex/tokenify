
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { Metaplex, walletAdapterIdentity } from '@metaplex-foundation/js';
import { TokenMetadata } from '@/types/metadata';
import {
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID as TOKEN_METADATA_PROGRAM_ID,
} from '@metaplex-foundation/mpl-token-metadata';

// Create a function to get a Metaplex instance with proper configuration
export const getMetaplex = (connection: Connection, wallet: any) => {
  return Metaplex.make(connection)
    .use(walletAdapterIdentity(wallet));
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
    
    if (!uri) {
      throw new Error("URI is required for metadata creation");
    }
    
    const mint = new PublicKey(mintAddress);
    
    // Directly use the token-metadata program to create metadata
    // This is more reliable than using Metaplex's higher-level functions
    const [metadataPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mint.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );
    
    console.log('Metadata PDA:', metadataPDA.toString());
    
    const metadataInstruction = createCreateMetadataAccountV3Instruction(
      {
        metadata: metadataPDA,
        mint: mint,
        mintAuthority: wallet.publicKey,
        payer: wallet.publicKey,
        updateAuthority: wallet.publicKey,
      },
      {
        createMetadataAccountArgsV3: {
          data: {
            name,
            symbol,
            uri,
            sellerFeeBasisPoints,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable: true,
          collectionDetails: null,
        },
      }
    );
    
    // Create and send the transaction
    const transaction = new Transaction().add(metadataInstruction);
    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = wallet.publicKey;
    
    console.log('Sending metadata transaction...');
    const signature = await wallet.sendTransaction(transaction, connection);
    
    console.log('Metadata transaction sent, signature:', signature);
    await connection.confirmTransaction(signature, 'confirmed');
    
    console.log('Metadata transaction confirmed');
    return metadataPDA.toString();
    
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
      attributes: nft.json?.attributes?.map(attr => ({
        trait_type: attr.trait_type || '',
        value: String(attr.value || '')
      })),
      properties: {
        ...(nft.json?.properties || {}),
        files: nft.json?.properties?.files?.map(file => ({
          uri: file.uri || '',
          type: file.type || 'image/png',
          cdn: file.cdn === true
        })) || [],
      },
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
