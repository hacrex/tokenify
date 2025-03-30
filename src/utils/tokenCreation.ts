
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
import { uploadMetadata, createTokenMetadata } from '@/utils/tokenMetadata';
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
    // Get a fresh blockhash right before sending the transaction
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    createTokenTx.recentBlockhash = blockhash;
    createTokenTx.lastValidBlockHeight = lastValidBlockHeight;
    
    // Send transaction
    console.log('Sending transaction...');
    const signature = await sendTransaction(createTokenTx, connection, {
      signers: [mintKeypair],
      preflightCommitment: 'confirmed',
      skipPreflight: false
    });
    
    console.log('Transaction sent! Signature:', signature);
    
    // Confirm transaction with a more reliable strategy
    console.log('Waiting for transaction confirmation...');
    
    // Use a more reliable confirmation method with retries
    let retries = 5;
    let confirmed = false;
    
    while (retries > 0 && !confirmed) {
      try {
        // Use a shorter timeout for each confirmation attempt
        const confirmation = await connection.confirmTransaction({
          signature,
          blockhash,
          lastValidBlockHeight
        }, 'confirmed');
        
        if (confirmation.value.err) {
          console.warn('Transaction confirmed but has errors:', confirmation.value.err);
        } else {
          confirmed = true;
          console.log('Transaction confirmed successfully!');
        }
        break;
      } catch (err) {
        console.warn(`Confirmation attempt failed, retries left: ${retries}`, err);
        retries--;
        
        // If we still have retries left, wait before trying again
        if (retries > 0) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }
    
    if (!confirmed) {
      // Even if we couldn't confirm, the transaction might have still succeeded
      // Let's check if the token account exists
      try {
        const tokenAccountInfo = await connection.getAccountInfo(mintKeypair.publicKey);
        if (tokenAccountInfo && tokenAccountInfo.data.length > 0) {
          console.log('Token account exists despite confirmation timeout');
          confirmed = true;
        }
      } catch (e) {
        console.error('Error checking token account:', e);
      }
    }
    
    if (!confirmed) {
      throw new Error('Could not confirm transaction after multiple attempts');
    }
    
    return {
      mintAddress: mintKeypair.publicKey.toBase58(),
      txHash: signature,
    };
  } catch (error) {
    console.error('Error in createSolanaToken:', error);
    throw error;
  }
};

// Upload token metadata to Arweave and create on-chain metadata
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
    
    // Add logo if available - important for token display
    if (tokenParams.logo) {
      tokenMetadata.image = tokenParams.logo;
      
      // Add image as a property file too for better wallet compatibility
      if (!tokenMetadata.properties) {
        tokenMetadata.properties = {};
      }
      
      if (!tokenMetadata.properties.files) {
        tokenMetadata.properties.files = [];
      }
      
      tokenMetadata.properties.files.push({
        uri: tokenParams.logo,
        type: 'image/png',
        cdn: false
      });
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
    
    // Add required attributes for token metadata
    tokenMetadata.attributes = [
      {
        trait_type: 'token_type',
        value: 'fungible'
      }
    ];
    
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
    try {
      const metadataAddress = await createTokenMetadata(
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
    } catch (metadataError) {
      console.error('Error creating on-chain metadata:', metadataError);
      
      // Even if on-chain metadata fails, return the metadata URI
      // so applications can still use it
      return {
        metadataUri,
        metadataAddress: null,
        error: metadataError.message
      };
    }
  } catch (error) {
    console.error('Error in setupTokenMetadata:', error);
    throw error;
  }
};
