
import { useCallback, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { TokenParams } from '@/types/token';
import { createSolanaToken } from '@/utils/token/createToken';
import { prepareAndUploadMetadata } from '@/utils/storage';
import { recordCreation } from '@/utils/recordCreation';
import { rememberCreatedToken } from '@/utils/token/myTokens';
import { getNetworkDisplayName } from '@/utils/network';
import { APPROX_RENT_AND_NETWORK_SOL, getFeeBreakdown } from '@/utils/token/feeCalculation';

type Status = 'pending' | 'success' | 'error' | null;

// Turn low-level errors into messages a creator can act on
const friendlyError = (error: unknown, requiredSol: number): string => {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (lower.includes('user rejected') || lower.includes('rejected the request') || lower.includes('declined')) {
    return 'You cancelled the transaction in your wallet. Nothing was created and you were not charged.';
  }
  if (lower.includes('expired') || lower.includes('block height exceeded')) {
    return 'The transaction expired before it was confirmed. Nothing was charged. Please try again.';
  }
  if (lower.includes('insufficient') || lower.includes('0x1')) {
    return `Not enough SOL in your wallet. You need roughly ${requiredSol.toFixed(2)} SOL for this token.`;
  }
  return message;
};

export const useTokenCreation = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txnHash, setTxnHash] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<Status>(null);
  const [metadataStatus, setMetadataStatus] = useState<Status>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inFlight = useRef(false);

  const { toast } = useToast();
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();

  const reset = useCallback(() => {
    setTxnHash(null);
    setMintAddress(null);
    setTransactionStatus(null);
    setMetadataStatus(null);
    setErrorMessage(null);
  }, []);

  const handleSubmit = async (tokenParams: TokenParams) => {
    // Block double submits (double click, re-render)
    if (inFlight.current) return;

    if (!publicKey) {
      setTransactionStatus('error');
      setErrorMessage('Please connect a wallet first.');
      return;
    }

    inFlight.current = true;
    reset();
    setIsSubmitting(true);
    setTransactionStatus('pending');

    const fees = getFeeBreakdown(tokenParams.authorities);
    const requiredSol = fees.totalSol + APPROX_RENT_AND_NETWORK_SOL;

    try {
      // Step 1: upload metadata. If this fails we STOP, so the user never pays for a token
      // that shows up as "Unknown token" in wallets.
      let metadataUri = '';
      const hasMetadata = Boolean(
        tokenParams.description || tokenParams.logo || tokenParams.website || tokenParams.socials
      );
      if (hasMetadata) {
        setMetadataStatus('pending');
        try {
          metadataUri = await prepareAndUploadMetadata(
            tokenParams.name,
            tokenParams.symbol,
            tokenParams.description || '',
            tokenParams.logo ?? null,
            {
              website: tokenParams.website,
              twitter: tokenParams.socials?.twitter,
              telegram: tokenParams.socials?.telegram,
              discord: tokenParams.socials?.discord,
              medium: tokenParams.socials?.medium,
            }
          );
          setMetadataStatus('success');
        } catch (uploadError) {
          setMetadataStatus('error');
          const reason = uploadError instanceof Error ? uploadError.message : 'unknown error';
          throw new Error(
            `Could not upload your logo and metadata (${reason}). Nothing was created and you were not charged. Please try again.`
          );
        }
      }

      // Step 2: create the token (one wallet approval)
      const result = await createSolanaToken(connection, publicKey, sendTransaction, {
        ...tokenParams,
        metadataUri,
      });

      rememberCreatedToken({
        mint: result.mintAddress,
        name: tokenParams.name,
        symbol: tokenParams.symbol,
        wallet: publicKey.toBase58(),
        network: getNetworkDisplayName(),
        createdAt: Date.now(),
      });
      void recordCreation(result.txHash);
      setMintAddress(result.mintAddress);
      setTxnHash(result.txHash);
      setTransactionStatus('success');
      toast({
        title: 'Token Created',
        description: `Your token ${tokenParams.symbol} has been created on Solana.`,
      });
    } catch (error) {
      console.error('Token creation error:', error);
      setTransactionStatus('error');
      setErrorMessage(friendlyError(error, requiredSol));
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    txnHash,
    mintAddress,
    transactionStatus,
    metadataStatus,
    errorMessage,
    handleSubmit,
    reset,
  };
};
