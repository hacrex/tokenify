import { getNetworkFromEnv } from '@/utils/network';

/**
 * Tell the backend about a finished creation so it can verify the fee on-chain and keep an
 * audit trail. Best effort: the token already exists, so a failure here must never be shown as
 * a creation failure.
 */
export async function recordCreation(signature: string): Promise<void> {
  try {
    await fetch('/.netlify/functions/record-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signature, network: getNetworkFromEnv() }),
    });
  } catch {
    // backend not configured or offline
  }
}
