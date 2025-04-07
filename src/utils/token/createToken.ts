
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
import { TokenParams } from '@/types/token';
import { getTokenMetadataInstructions } from './metadataInstructions';
import { calculateFee, createFeeInstruction } from './feeCalculation';

// Create token on the Solana blockchain with improved logging and error handling
export const createSolanaToken = async (
  connection: Connection,
  publicKey: PublicKey,
  sendTransaction: (transaction: Transaction, connection: Connection, options?: any) => Promise<string>,
  tokenParams: TokenParams
) => {
  console.log('Creating Solana token with params:', {
    name: tokenParams.name,
    symbol: tokenParams.symbol,
    supply: tokenParams.supply,
    decimals: tokenParams.decimals,
    authorities: tokenParams.authorities
  });

  // Validate decimals - Solana only supports 0-9 decimals for tokens
  if (tokenParams.decimals < 0 || tokenParams.decimals > 9) {
    throw new Error(`Invalid decimals value: ${tokenParams.decimals}. Must be between 0 and 9.`);
  }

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
  
  // Calculate fee based on authority revocations
  const totalFee = calculateFee(tokenParams);
  
  // Add fee transfer instruction if any authorities are revoked - CRUCIAL TO BE BEFORE TOKEN CREATION
  const feeInstruction = createFeeInstruction(publicKey, totalFee);
  if (feeInstruction) {
    createTokenTx.add(feeInstruction);
  }
  
  // Fix: Always pass the connected wallet's public key as the authority 
  // even when we plan to revoke it later
  createTokenTx.add(
    createInitializeMintInstruction(
      mintKeypair.publicKey, // mint pubkey
      decimals, // decimals
      publicKey, // mint authority (always set initially)
      tokenParams.authorities?.freeze !== false ? publicKey : null, // freeze authority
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
      BigInt(parseFloat(tokenParams.supply) * (10 ** decimals))
    )
  );
  
  // Add metadata creation in the same transaction if possible
  try {
    if (tokenParams.name) {
      console.log('Adding metadata creation to the same transaction');
      
      // We'll integrate metadata creation directly here to avoid a second wallet popup
      const metadataInstructions = await getTokenMetadataInstructions(
        connection,
        mintKeypair.publicKey,
        publicKey,
        tokenParams
      );
      
      if (metadataInstructions && metadataInstructions.length > 0) {
        // Add metadata instructions to the same transaction
        metadataInstructions.forEach(instruction => {
          createTokenTx.add(instruction);
        });
        console.log('Metadata instructions added to transaction');
      }
    }
  } catch (err) {
    console.warn('Could not include metadata in the main transaction:', err);
    // Continue without metadata - we'll handle it separately if needed
  }
  
  console.log('Transaction created with', createTokenTx.instructions.length, 'instructions');
  
  return await sendTokenTransaction(connection, createTokenTx, mintKeypair, publicKey, sendTransaction);
};

// Separate function to send the token transaction
async function sendTokenTransaction(
  connection: Connection,
  transaction: Transaction,
  mintKeypair: Keypair,
  publicKey: PublicKey,
  sendTransaction: (transaction: Transaction, connection: Connection, options?: any) => Promise<string>
) {
  try {
    // Get a fresh blockhash right before sending the transaction
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    
    // Send transaction
    console.log('Sending transaction...');
    const signature = await sendTransaction(transaction, connection, {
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
        
        if (retries > 0) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }
    
    if (!confirmed) {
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
}
