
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
import { createTokenMetadata } from '@/utils/tokenMetadata';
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
      update?: boolean;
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
  
  // Create an account for the mint
  createTokenTx.add(
    SystemProgram.createAccount({
      fromPubkey: publicKey,
      newAccountPubkey: mintKeypair.publicKey,
      space: MINT_SIZE,
      lamports,
      programId: TOKEN_PROGRAM_ID,
    })
  );
  
  // Fix: Always pass the connected wallet's public key as the authority 
  // even when we plan to revoke it later
  createTokenTx.add(
    createInitializeMintInstruction(
      mintKeypair.publicKey, // mint pubkey
      decimals, // decimals
      publicKey, // mint authority (always set initially)
      publicKey, // freeze authority (always set initially)
      TOKEN_PROGRAM_ID
    )
  );
  
  // Add fee transfer instruction if any authorities are revoked
  const FEE_RECEIVER = new PublicKey('nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3');
  let totalFee = 0;
  
  if (!tokenParams.authorities?.freeze) totalFee += 0.1;
  if (!tokenParams.authorities?.mint) totalFee += 0.1;
  if (!tokenParams.authorities?.update) totalFee += 0.1;
  
  if (totalFee > 0) {
    const feeInLamports = totalFee * 1_000_000_000; // Convert SOL to lamports
    console.log(`Adding fee transfer of ${totalFee} SOL (${feeInLamports} lamports) to ${FEE_RECEIVER.toString()}`);
    
    createTokenTx.add(
      SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: FEE_RECEIVER,
        lamports: feeInLamports,
      })
    );
  }
  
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
  
  // We'll add instructions to revoke authorities if requested, after minting
  // This way we initialize with authorities and then revoke them properly
  
  // TODO: Add proper authority revocation instructions here
  // This will be implemented in a future update
  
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
    metadataUri?: string; // Added to accept a pre-uploaded URI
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
    
    // If we already have a metadata URI (uploaded to Pinata), use it directly
    let metadataUri = tokenParams.metadataUri;
    
    // Create on-chain metadata
    console.log('Creating on-chain metadata with URI:', metadataUri);
    try {
      const metadataAddress = await createTokenMetadata(
        connection,
        wallet,
        mintAddress,
        metadataUri || '', // URI should be provided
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
        error: metadataError instanceof Error ? metadataError.message : 'Unknown error'
      };
    }
  } catch (error) {
    console.error('Error in setupTokenMetadata:', error);
    throw error;
  }
};
