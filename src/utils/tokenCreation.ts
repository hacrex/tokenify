
import { Connection, PublicKey, Keypair, Transaction, SystemProgram } from '@solana/web3.js';
import { 
  createInitializeMintInstruction,
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction
} from '@solana/spl-token';
import { prepareAndUploadMetadata, uploadLogoToIPFS } from '@/utils/storage';
import { createTokenMetadata } from '@/utils/tokenMetadata';

// Create token on the Solana blockchain
export const createSolanaToken = async (
  connection: Connection,
  publicKey: PublicKey,
  sendTransaction: (transaction: Transaction, connection: Connection, options?: any) => Promise<string>,
  tokenParams: {
    name: string;
    symbol: string;
    supply: string;
    decimals: number;
    authorities?: {
      freeze?: boolean;
      mint?: boolean;
    };
    description?: string;
    logo?: string | null;
    website?: string;
    socials?: {
      twitter?: string;
      telegram?: string;
      discord?: string;
      medium?: string;
    };
  }
) => {
  // Create mint keypair
  const mintKeypair = Keypair.generate();
  const lamports = await getMinimumBalanceForRentExemptMint(connection);
  const decimals = tokenParams.decimals;
  
  // Create token transaction
  const createTokenTx = new Transaction();
  
  createTokenTx.add(
    SystemProgram.createAccount({
      fromPubkey: publicKey,
      newAccountPubkey: mintKeypair.publicKey,
      space: MINT_SIZE,
      lamports,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMintInstruction(
      mintKeypair.publicKey,
      decimals,
      publicKey,
      tokenParams.authorities?.freeze ? publicKey : null,
      TOKEN_PROGRAM_ID
    )
  );
  
  // Create associated token account
  const associatedTokenAccount = await getAssociatedTokenAddress(
    mintKeypair.publicKey,
    publicKey
  );
  
  createTokenTx.add(
    createAssociatedTokenAccountInstruction(
      publicKey,
      associatedTokenAccount,
      publicKey,
      mintKeypair.publicKey
    ),
    createMintToInstruction(
      mintKeypair.publicKey,
      associatedTokenAccount,
      publicKey,
      BigInt(Number(tokenParams.supply) * (10 ** decimals))
    )
  );
  
  // Send transaction
  const signature = await sendTransaction(createTokenTx, connection, {
    signers: [mintKeypair],
  });
  
  // Confirm transaction
  await connection.confirmTransaction(signature, 'confirmed');
  
  return {
    mintAddress: mintKeypair.publicKey.toBase58(),
    txHash: signature,
  };
};

// Upload token metadata to IPFS and create on-chain metadata
export const setupTokenMetadata = async (
  connection: Connection,
  wallet: any,
  tokenParams: {
    name: string;
    symbol: string;
    logo?: string | null;
    description?: string;
    website?: string;
    socials?: {
      twitter?: string;
      telegram?: string;
      discord?: string;
      medium?: string;
    };
  },
  mintAddress: string
) => {
  // Upload the logo to IPFS if available
  let imageUrl = '';
  if (tokenParams.logo) {
    imageUrl = await uploadLogoToIPFS(tokenParams.logo, tokenParams.symbol);
  }
  
  // Prepare links object
  const links: Record<string, string> = {};
  if (tokenParams.website) links.website = tokenParams.website;
  if (tokenParams.socials?.twitter) links.twitter = tokenParams.socials.twitter;
  if (tokenParams.socials?.telegram) links.telegram = tokenParams.socials.telegram;
  if (tokenParams.socials?.discord) links.discord = tokenParams.socials.discord;
  if (tokenParams.socials?.medium) links.medium = tokenParams.socials.medium;
  
  // Upload metadata to IPFS
  const metadataUri = await prepareAndUploadMetadata(
    tokenParams.name,
    tokenParams.symbol,
    tokenParams.description || '',
    tokenParams.logo,
    links
  );
  
  // Create on-chain metadata
  const metadataAddress = await createTokenMetadata(
    connection,
    wallet,
    mintAddress,
    metadataUri,
    tokenParams.name,
    tokenParams.symbol,
    0 // No royalties for fungible tokens
  );
  
  return {
    metadataUri,
    metadataAddress,
  };
};
