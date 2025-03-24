
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { TokenParams } from '@/types/token';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { 
  Keypair, 
  SystemProgram, 
  PublicKey, 
  Transaction
} from '@solana/web3.js';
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
import { prepareAndUploadMetadata, uploadLogoToIPFS } from '@/utils/storage';
import { TokenMetadata } from '@/types/metadata';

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
      setTxnHash(signature);
      
      console.log('Token created successfully!', {
        mintAddress: mintAddressString,
        name: tokenParams.name,
        symbol: tokenParams.symbol
      });
      
      // After token is created, add metadata
      try {
        toast({
          title: "Creating Token Metadata",
          description: "Uploading token information to make it visible in wallets...",
        });
        
        // Create proper token metadata
        let imageUrl = '';
        if (tokenParams.logo) {
          // Upload the logo to IPFS if available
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
        
        console.log('Metadata URI:', metadataUri);
        
        // Create on-chain metadata
        await createTokenMetadata(
          connection,
          { publicKey },
          mintAddressString,
          metadataUri,
          tokenParams.name,
          tokenParams.symbol,
          0 // No royalties for fungible tokens
        );
        
        console.log('Token metadata created successfully');
        
        toast({
          title: "Success!",
          description: `Your token ${tokenParams.symbol} has been created with complete metadata`,
        });
      } catch (metadataError) {
        console.error("Metadata creation error:", metadataError);
        toast({
          title: "Metadata Warning",
          description: "Token was created, but there was an issue with metadata. It may not display correctly in some wallets.",
          variant: "warning",
        });
      }
      
      // Continue to next step regardless of metadata outcome (token was created)
      setCurrentStep(currentStep + 1);
      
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
