import { Connection, Keypair } from '@solana/web3.js';
import { MetaplexMetadata } from './metaplexMetadata';

// ...existing code...

const connection = new Connection('https://api.mainnet-beta.solana.com');
const walletKeypair = Keypair.fromSecretKey(Uint8Array.from([...your_secret_key_array]));

const metaplexMetadata = new MetaplexMetadata(connection, walletKeypair);

// Example: Fetch metadata
const mintAddress = 'YourMintAddressHere';
metaplexMetadata.fetchMetadata(mintAddress).then((metadata) => {
  console.log('Fetched Metadata:', metadata);
});

// Example: Create metadata
const newMetadata = {
  name: 'Your NFT Name',
  symbol: 'NFTSYMBOL',
  description: 'Your NFT Description',
  sellerFeeBasisPoints: 500, // 5% royalty
  image: 'https://example.com/image.png',
};
metaplexMetadata.createMetadata(mintAddress, newMetadata).then(() => {
  console.log('Metadata created successfully');
});
