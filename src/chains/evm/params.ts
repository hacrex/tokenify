import { isAddress, parseUnits } from 'viem';

export interface EvmTokenInput {
  name: string;
  symbol: string;
  decimals: number;
  /** Whole tokens, for example "1000000". */
  supply: string;
  mintable: boolean;
}

export const MAX_UINT256 = (BigInt(1) << BigInt(256)) - BigInt(1);

export const validateEvmToken = (input: EvmTokenInput): string | null => {
  const name = input.name.trim();
  if (name.length < 1 || name.length > 40) return 'Name must be 1 to 40 characters.';
  if (!/^[A-Za-z0-9]{1,11}$/.test(input.symbol.trim())) return 'Symbol must be 1 to 11 letters or digits.';
  if (!Number.isInteger(input.decimals) || input.decimals < 0 || input.decimals > 18) return 'Decimals must be between 0 and 18.';
  if (!/^[0-9]+$/.test(input.supply.trim())) return 'Supply must be a whole number.';
  const raw = parseUnits(input.supply.trim(), input.decimals);
  if (raw <= BigInt(0)) return 'Supply must be greater than zero.';
  // Leave room so a later mint can never overflow
  if (raw > MAX_UINT256 / BigInt(2)) return 'Supply is too large.';
  return null;
};

export const toRawSupply = (input: EvmTokenInput): bigint => parseUnits(input.supply.trim(), input.decimals);

/**
 * Platform fee for a chain, from env. Zero unless the owner sets BOTH a receiver and an amount,
 * so no fee address is ever hardcoded in the app.
 * VITE_EVM_FEE_RECEIVER=0x...   VITE_EVM_FEE_<CHAINKEY>=0.002   (in the chain's native currency)
 */
export const getEvmFee = (
  chainKey: string,
  env: Record<string, string | undefined> = import.meta.env
): { receiver: `0x${string}`; value: bigint } | null => {
  const receiver = env.VITE_EVM_FEE_RECEIVER?.trim();
  const amount = env[`VITE_EVM_FEE_${chainKey.toUpperCase()}`]?.trim();
  if (!receiver || !amount || !isAddress(receiver)) return null;
  let value: bigint;
  try {
    value = parseUnits(amount, 18);
  } catch {
    return null;
  }
  return value > BigInt(0) ? { receiver: receiver as `0x${string}`, value } : null;
};
