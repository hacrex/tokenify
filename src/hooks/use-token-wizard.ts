import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { TokenParams } from '@/types/token';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { 
  Keypair, 
  SystemProgram, 
  PublicKey, 
  Transaction,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction
} from '@solana/web3.js';
import {
  createInitializeMintInstruction,
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  getMint,
  createMint,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  MintLayout
} from '@solana/spl-token';

export const useTokenWizard = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnHash, setTxnHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  
  const [tokenParams, setTokenParams] = useState<TokenParams>({
    name: '',
    symbol: '',
    supply: '1000000000',
    decimals: 9,
    website: '',
    description: '',
    logo: null,
    authorities: {
      freeze: false,
      mint: false,
      update: false,
    },
    socials: {
      twitter: '',
      telegram: '',
      discord: '',
      medium: '',
    },
    creatorInfo: {
      name: 'CoinLauncher',
    },
  });
  
  const updateTokenParams = (params: Partial<TokenParams>) => {
    setTokenParams(prev => ({ ...prev, ...params }));
  };
  
  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };
  
  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };
  
  const handleSubmit = async () => {
    if (!publicKey) {
      toast({
        title: "Error",
        description: "Please connect a wallet first",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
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
      
      setTxnHash(signature);
      
      setCurrentStep(currentStep + 1);
      
      toast({
        title: "Success!",
        description: `Your token ${tokenParams.symbol} has been created successfully on Solana devnet`,
      });
      
      console.log('Token created with mint address:', mintAddressString);
      
    } catch (error) {
      console.error("Token creation error:", error);
      toast({
        title: "Transaction Failed",
        description: "There was an error creating your token. Please make sure you have enough SOL in your wallet on devnet.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const createTokenMetadata = async (
    mintAddress: PublicKey,
    name: string,
    symbol: string,
    description: string = '',
    image: string | null = null
  ) => {
    if (!publicKey) return;
    
    try {
      console.log('Would create metadata for token:', {
        mint: mintAddress.toBase58(),
        name,
        symbol,
        description,
        imageUrl: image
      });
    } catch (error) {
      console.error('Error with token metadata:', error);
      toast({
        title: "Metadata Warning",
        description: "Token was created, but there was an issue with metadata. Some wallets may not display the token correctly.",
        variant: "destructive",
      });
    }
  };
  
  const prepareMetadata = async (
    name: string,
    symbol: string,
    description: string,
    image: string | null
  ): Promise<string> => {
    return `https://metadata.coinlauncher.example/${name.toLowerCase().replace(/\s+/g, '-')}.json`;
  };

  return {
    currentStep,
    connectedWallet,
    isSubmitting,
    txnHash,
    mintAddress,
    tokenParams,
    setConnectedWallet,
    updateTokenParams,
    handleNext,
    handleBack,
    handleSubmit,
  };
};
