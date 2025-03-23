
import { PublicKey, Transaction, Keypair, SystemProgram } from '@solana/web3.js';
import {
  getMinimumBalanceForRentExemptMint,
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createInitializeMintInstruction,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
} from '@solana/spl-token';
import { TokenParams } from '@/types/token';
import { useToast } from '@/hooks/use-toast';
import { createTokenMetadata } from './token-metadata';

export async function createToken(
  connection: any,
  publicKey: PublicKey | null,
  sendTransaction: any,
  tokenParams: TokenParams,
  toast: ReturnType<typeof useToast>["toast"],
  setMintAddress: (address: string) => void,
  setTxnHash: (hash: string) => void,
  setCurrentStep: (step: number) => void,
  currentStep: number
) {
  if (!publicKey) {
    toast({
      title: "Error",
      description: "Please connect a wallet first",
      variant: "destructive",
    });
    return;
  }
  
  try {
    toast({
      title: "Processing Transaction",
      description: "Creating your token on Solana blockchain (devnet)...",
    });
    
    const mintKeypair = Keypair.generate();
    const lamports = await getMinimumBalanceForRentExemptMint(connection);
    
    const decimals = tokenParams.decimals;
    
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
    
    const signature = await sendTransaction(createTokenTx, connection, {
      signers: [mintKeypair],
    });
    
    await connection.confirmTransaction(signature, 'confirmed');
    
    const mintAddressString = mintKeypair.publicKey.toBase58();
    setMintAddress(mintAddressString);
    
    console.log('Token created successfully!', {
      mintAddress: mintAddressString,
      name: tokenParams.name,
      symbol: tokenParams.symbol
    });
    
    // After creating the token, create and register the token metadata
    await createTokenMetadata(
      connection,
      publicKey,
      mintKeypair.publicKey,
      tokenParams.name,
      tokenParams.symbol,
      tokenParams.description || '',
      tokenParams.logo,
      tokenParams,
      toast
    );
    
    setTxnHash(signature);
    
    setCurrentStep(currentStep + 1);
    
    toast({
      title: "Success!",
      description: `Your token ${tokenParams.symbol} has been created successfully on Solana devnet`,
    });
    
    console.log('Token created with mint address:', mintAddressString);
    
    return { mintAddress: mintAddressString, txnHash: signature };
  } catch (error) {
    console.error("Token creation error:", error);
    toast({
      title: "Transaction Failed",
      description: "There was an error creating your token. Please make sure you have enough SOL in your wallet on devnet.",
      variant: "destructive",
    });
    return null;
  }
}
