
import { PublicKey, TransactionInstruction } from '@solana/web3.js';
import {
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID,
} from '@metaplex-foundation/mpl-token-metadata';
import { TokenParams } from '@/types/token';
import { MAX_NAME_BYTES, MAX_SYMBOL_BYTES, MAX_URI_BYTES } from '@/lib/validation';

const byteLength = (value: string): number => new TextEncoder().encode(value).length;

/**
 * Builds the on-chain metadata instruction so it can ride in the same transaction as the mint
 * (one wallet popup). Throws on any problem: a token without metadata shows up as "Unknown token"
 * in wallets, so callers must not silently continue without it.
 *
 * isMutable=false makes the metadata permanently immutable, which is what "revoke update
 * authority" means for a token.
 */
export function getTokenMetadataInstructions(
  mintPublicKey: PublicKey,
  walletPublicKey: PublicKey,
  tokenParams: TokenParams,
  isMutable: boolean
): TransactionInstruction[] {
  const name = tokenParams.name.trim();
  const symbol = tokenParams.symbol.trim();
  const uri = tokenParams.metadataUri || '';

  if (byteLength(name) > MAX_NAME_BYTES) throw new Error(`Token name is longer than ${MAX_NAME_BYTES} bytes.`);
  if (byteLength(symbol) > MAX_SYMBOL_BYTES) throw new Error(`Token symbol is longer than ${MAX_SYMBOL_BYTES} bytes.`);
  if (byteLength(uri) > MAX_URI_BYTES) throw new Error(`Metadata URI is longer than ${MAX_URI_BYTES} bytes.`);

  const [metadataPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('metadata'), PROGRAM_ID.toBuffer(), mintPublicKey.toBuffer()],
    PROGRAM_ID
  );

  return [
    createCreateMetadataAccountV3Instruction(
      {
        metadata: metadataPDA,
        mint: mintPublicKey,
        mintAuthority: walletPublicKey,
        payer: walletPublicKey,
        updateAuthority: walletPublicKey,
      },
      {
        createMetadataAccountArgsV3: {
          data: {
            name,
            symbol,
            uri,
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable,
          collectionDetails: null,
        },
      }
    ),
  ];
}
