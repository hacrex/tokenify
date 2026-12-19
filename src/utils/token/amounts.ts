
// Exact token amount math. Never use floating point for on-chain amounts:
// parseFloat(x) * 10 ** decimals loses precision above 2^53 and can produce non-integers.

// Largest value an SPL token amount (u64) can hold, in raw units
export const U64_MAX = BigInt('18446744073709551615');

const pow10 = (decimals: number): bigint => BigInt('1' + '0'.repeat(decimals));

/**
 * Convert a human supply string ("1000000" or "1000.5") to raw on-chain units.
 * Throws a user-readable Error for invalid input or values that do not fit in a u64.
 */
export function toRawAmount(supply: string, decimals: number): bigint {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 9) {
    throw new Error('Decimals must be a whole number between 0 and 9.');
  }

  const clean = (supply ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) {
    throw new Error('Total supply must be a positive number.');
  }

  const [whole, fraction = ''] = clean.split('.');
  if (fraction.length > decimals) {
    throw new Error(`Total supply can have at most ${decimals} decimal places.`);
  }

  const raw = BigInt(whole) * pow10(decimals) + (fraction ? BigInt(fraction.padEnd(decimals, '0')) : BigInt(0));

  if (raw <= BigInt(0)) {
    throw new Error('Total supply must be greater than zero.');
  }
  if (raw > U64_MAX) {
    throw new Error(
      `Total supply is too large for ${decimals} decimals. The maximum is ${formatMaxSupply(decimals)} tokens.`
    );
  }
  return raw;
}

// Largest whole-token supply allowed for a given number of decimals
export function maxSupplyForDecimals(decimals: number): bigint {
  return U64_MAX / pow10(decimals);
}

export function formatMaxSupply(decimals: number): string {
  return maxSupplyForDecimals(decimals).toLocaleString('en-US');
}
