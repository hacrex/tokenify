
import { PublicKey } from '@solana/web3.js';
import { TokenParams } from '@/types/token';

// Helper function to get metadata instructions for the same transaction
// This avoids a second wallet popup
export async function getTokenMetadataInstructions(
  connection: any,
  mintPublicKey: PublicKey,
  walletPublicKey: PublicKey,
  tokenParams: TokenParams
) {
  try {
    // Import necessary functions from the token metadata module
    const { 
      createCreateMetadataAccountV3Instruction, 
      PROGRAM_ID 
    } = await import('@metaplex-foundation/mpl-token-metadata');
    
    // Find the metadata account address
    const [metadataPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        PROGRAM_ID.toBuffer(),
        mintPublicKey.toBuffer(),
      ],
      PROGRAM_ID
    );
    
    // Create the metadata instruction
    const instruction = createCreateMetadataAccountV3Instruction(
      {
        metadata: metadataPDA,
        mint: mintPublicKey,
        mintAuthority: walletPublicKey,
        payer: walletPublicKey,
        updateAuthority: walletPublicKey,
      },
      {
        createMetadataAccountArgsV3: {
          data: {
            name: tokenParams.name,
            symbol: tokenParams.symbol,
            uri: tokenParams.metadataUri || '',
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable: true,
          collectionDetails: null,
        },
      }
    );
    
    return [instruction];
  } catch (error) {
    console.error('Error getting metadata instructions:', error);
    return null;
  }
}
