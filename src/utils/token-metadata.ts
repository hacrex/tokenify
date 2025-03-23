
import { PublicKey } from '@solana/web3.js';
import { Metaplex } from '@metaplex-foundation/js';
import { TokenParams } from '@/types/token';
import { useToast } from '@/hooks/use-toast';

export async function createTokenMetadata(
  connection: any,
  publicKey: PublicKey,
  mintAddress: PublicKey,
  name: string,
  symbol: string,
  description: string = '',
  image: string | null = null,
  tokenParams: TokenParams,
  toast: ReturnType<typeof useToast>["toast"]
) {
  if (!publicKey) return null;
  
  try {
    console.log('Creating metadata for token:', {
      mint: mintAddress.toBase58(),
      name,
      symbol,
      description,
      imageUrl: image
    });
    
    // Initialize Metaplex with the connection
    const metaplex = new Metaplex(connection);
    
    // Set the identity for metadata creation
    metaplex.identity().setDriver({
      publicKey: publicKey,
      signTransaction: async (tx) => {
        tx.feePayer = publicKey;
        return tx;
      },
      signAllTransactions: async (txs) => {
        return txs.map(tx => {
          tx.feePayer = publicKey;
          return tx;
        });
      },
    });
    
    // Create token metadata
    const { uri } = await metaplex.nfts().uploadMetadata({
      name: name,
      symbol: symbol,
      description: description,
      image: image || undefined,
      external_url: tokenParams.website || undefined,
      properties: {
        creators: [{
          address: publicKey.toBase58(),
          share: 100,
        }],
      },
    });
    
    console.log('Metadata URI:', uri);
    
    // Create on-chain metadata
    const { response } = await metaplex.nfts().createSft({
      uri,
      name,
      symbol,
      sellerFeeBasisPoints: 0,
      tokenStandard: 'Fungible' as any,
      decimals: tokenParams.decimals,
      mint: mintAddress,
    });
    
    console.log('Metadata created with transaction:', response.signature);
    
    toast({
      title: "Metadata Created",
      description: "Token metadata has been registered successfully",
    });
    
    return response.signature;
  } catch (error) {
    console.error('Error creating token metadata:', error);
    toast({
      title: "Metadata Warning",
      description: "Token was created, but there was an issue with metadata. Some wallets may not display the token correctly.",
      variant: "destructive",
    });
    return null;
  }
}
