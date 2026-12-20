import { PublicKey } from '@solana/web3.js';

export const MAX_RECIPIENTS = 1000;

export interface Recipient {
  /** line number in the pasted text, 1-based (first occurrence when merged) */
  line: number;
  address: string;
  /** amount in raw on-chain units (lamports for SOL) */
  raw: bigint;
}

export interface ParseError {
  line: number;
  message: string;
  text: string;
}

export interface ParseResult {
  recipients: Recipient[];
  errors: ParseError[];
  /** rows that were merged into an earlier row for the same address */
  mergedDuplicates: number;
  /** same address appeared again and was kept as a separate row (mergeDuplicates off) */
  keptDuplicates: number;
  tooMany: boolean;
}

const U64_MAX = BigInt('18446744073709551615');

/** Decimal string to raw units. Returns an error string instead of throwing. */
export function parseAmount(text: string, decimals: number): { raw: bigint } | { error: string } {
  if (!/^\d+(\.\d+)?$/.test(text)) {
    return { error: `"${text}" is not a valid amount (use digits and a dot, no commas).` };
  }
  const [whole, fraction = ''] = text.split('.');
  if (fraction.length > decimals) {
    return { error: `Amount has more than ${decimals} decimal places.` };
  }
  const raw = BigInt(whole + fraction.padEnd(decimals, '0'));
  if (raw <= BigInt(0)) return { error: 'Amount must be greater than zero.' };
  if (raw > U64_MAX) return { error: 'Amount is too large.' };
  return { raw };
}

const isValidAddress = (value: string): boolean => {
  if (value.length < 32 || value.length > 44) return false;
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
};

/**
 * Parse pasted or uploaded recipient lists. One recipient per line: `address amount`, separated
 * by comma, semicolon, tab or spaces. A header row and `#` comment lines are ignored.
 */
export function parseRecipients(
  input: string,
  decimals: number,
  options: { mergeDuplicates: boolean } = { mergeDuplicates: true }
): ParseResult {
  const lines = input.replace(/^\uFEFF/, '').split(/\r?\n/);
  const recipients: Recipient[] = [];
  const errors: ParseError[] = [];
  const indexByAddress = new Map<string, number>();
  let mergedDuplicates = 0;
  let keptDuplicates = 0;
  let sawData = false;

  lines.forEach((rawLine, i) => {
    const line = i + 1;
    const text = rawLine.trim();
    if (!text || text.startsWith('#')) return;

    const parts = text.split(/[\s,;]+/).filter(Boolean);

    // Skip one header row such as "address,amount" before any data
    if (!sawData && /^(address|wallet|recipient|owner|pubkey)/i.test(parts[0]) && !isValidAddress(parts[0])) {
      return;
    }
    sawData = true;

    if (parts.length < 2) {
      errors.push({ line, text, message: 'Expected an address and an amount.' });
      return;
    }
    if (parts.length > 2) {
      errors.push({ line, text, message: 'Too many columns. Use only: address, amount.' });
      return;
    }
    const [address, amountText] = parts;
    if (!isValidAddress(address)) {
      errors.push({ line, text, message: 'Not a valid Solana address.' });
      return;
    }
    const amount = parseAmount(amountText, decimals);
    if ('error' in amount) {
      errors.push({ line, text, message: amount.error });
      return;
    }

    const existing = indexByAddress.get(address);
    if (existing !== undefined) {
      if (options.mergeDuplicates) {
        const sum = recipients[existing].raw + amount.raw;
        if (sum > U64_MAX) {
          errors.push({ line, text, message: 'Merged amount for this address is too large.' });
          return;
        }
        recipients[existing].raw = sum;
        mergedDuplicates++;
        return;
      }
      keptDuplicates++;
    } else {
      indexByAddress.set(address, recipients.length);
    }
    recipients.push({ line, address, raw: amount.raw });
  });

  return {
    recipients,
    errors,
    mergedDuplicates,
    keptDuplicates,
    tooMany: recipients.length > MAX_RECIPIENTS,
  };
}

/** Raw units back to a human string without float math */
export function formatRaw(raw: bigint, decimals: number): string {
  const negative = raw < BigInt(0);
  const digits = (negative ? -raw : raw).toString().padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = decimals > 0 ? digits.slice(-decimals).replace(/0+$/, '') : '';
  const wholeFormatted = BigInt(whole).toLocaleString('en-US');
  return `${negative ? '-' : ''}${wholeFormatted}${fraction ? '.' + fraction : ''}`;
}
