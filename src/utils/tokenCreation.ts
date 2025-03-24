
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
import { uploadMetadata } from '@/utils/tokenMetadata';
import { TokenMetadata } from '@/types/metadata';

// Create token on the Solana blockchain with improved logging and error handling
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
  console.log('Creating Solana token with params:', {
    name: tokenParams.name,
    symbol: tokenParams.symbol,
    supply: tokenParams.supply,
    decimals: tokenParams.decimals,
    authorities: tokenParams.authorities
  });

  // Create mint keypair
  const mintKeypair = Keypair.generate();
  console.log('Generated mint keypair with public key:', mintKeypair.publicKey.toString());
  
  const lamports = await getMinimumBalanceForRentExemptMint(connection);
  console.log('Minimum balance for rent exemption:', lamports);
  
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
  
  console.log('Associated token account:', associatedTokenAccount.toString());
  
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
  
  console.log('Transaction created with', createTokenTx.instructions.length, 'instructions');
  
  try {
    // Send transaction
    console.log('Sending transaction...');
    const signature = await sendTransaction(createTokenTx, connection, {
      signers: [mintKeypair],
    });
    
    console.log('Transaction sent! Signature:', signature);
    
    // Confirm transaction with longer timeout and more retries
    console.log('Waiting for transaction confirmation...');
    const confirmation = await connection.confirmTransaction(
      { signature, lastValidBlockHeight: 1000, blockhash: createTokenTx.recentBlockhash! }, 
      'confirmed'
    );
    
    console.log('Transaction confirmed!', confirmation);
    
    return {
      mintAddress: mintKeypair.publicKey.toBase58(),
      txHash: signature,
    };
  } catch (error) {
    console.error('Error in createSolanaToken:', error);
    throw error;
  }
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
  try {
    console.log('Setting up token metadata for mint:', mintAddress);
    
    // Prepare metadata object
    const tokenMetadata: TokenMetadata = {
      name: tokenParams.name,
      symbol: tokenParams.symbol,
      description: tokenParams.description || '',
    };
    
    // Add logo if available
    if (tokenParams.logo) {
      tokenMetadata.image = tokenParams.logo;
    }
    
    // Prepare links object
    if (tokenParams.website || tokenParams.socials) {
      tokenMetadata.links = {};
      
      if (tokenParams.website) {
        tokenMetadata.links.website = tokenParams.website;
      }
      
      if (tokenParams.socials) {
        if (tokenParams.socials.twitter) tokenMetadata.links.twitter = tokenParams.socials.twitter;
        if (tokenParams.socials.telegram) tokenMetadata.links.telegram = tokenParams.socials.telegram;
        if (tokenParams.socials.discord) tokenMetadata.links.discord = tokenParams.socials.discord;
        if (tokenParams.socials.medium) tokenMetadata.links.medium = tokenParams.socials.medium;
      }
    }
    
    console.log('Prepared token metadata:', tokenMetadata);
    
    // Upload metadata to Arweave/IPFS
    console.log('Uploading metadata...');
    const metadataUri = await uploadMetadata(
      connection,
      wallet,
      tokenMetadata
    );
    
    console.log('Metadata uploaded with URI:', metadataUri);
    
    // Create on-chain metadata
    console.log('Creating on-chain metadata...');
    const metadataAddress = await (await import('./tokenMetadata')).createTokenMetadata(
      connection,
      wallet,
      mintAddress,
      metadataUri,
      tokenParams.name,
      tokenParams.symbol,
      0 // No royalties for fungible tokens
    );
    
    console.log('On-chain metadata created at address:', metadataAddress);
    
    return {
      metadataUri,
      metadataAddress,
    };
  } catch (error) {
    console.error('Error in setupTokenMetadata:', error);
    throw error;
  }
};
