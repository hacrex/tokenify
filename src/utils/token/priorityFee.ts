import { ComputeBudgetProgram, TransactionInstruction } from '@solana/web3.js';

export type PriorityLevel = 'none' | 'fast' | 'turbo';

// Price per compute unit, in micro-lamports. Total priority fee = price * compute units used.
export const PRIORITY_PRESETS: Record<PriorityLevel, { label: string; microLamports: number; hint: string }> = {
  none: { label: 'Standard', microLamports: 0, hint: 'No extra fee. May be slow when the network is busy.' },
  fast: { label: 'Fast', microLamports: 100_000, hint: 'Small tip to land quicker.' },
  turbo: { label: 'Turbo', microLamports: 1_000_000, hint: 'Higher tip for congested periods.' },
};

// Used only for the estimate shown before signing. The real limit comes from the simulation.
export const ESTIMATED_COMPUTE_UNITS = 120_000;

export function getPriorityMicroLamports(level: PriorityLevel | undefined): number {
  return PRIORITY_PRESETS[level ?? 'none'].microLamports;
}

// Priority fee in integer lamports (rounded up so the estimate is never too low)
export function priorityFeeLamports(level: PriorityLevel | undefined, computeUnits: number): number {
  return Math.ceil((getPriorityMicroLamports(level) * computeUnits) / 1_000_000);
}

export function estimatePriorityFeeSol(level: PriorityLevel | undefined): number {
  return priorityFeeLamports(level, ESTIMATED_COMPUTE_UNITS) / 1_000_000_000;
}

// Compute budget instructions go FIRST in the transaction. Returns [] for the standard level.
export function computeBudgetInstructions(
  level: PriorityLevel | undefined,
  computeUnits: number
): TransactionInstruction[] {
  const microLamports = getPriorityMicroLamports(level);
  if (microLamports <= 0) return [];
  return [
    ComputeBudgetProgram.setComputeUnitLimit({ units: computeUnits }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports }),
  ];
}

// Limit = what the simulation used + 20% headroom + room for the two budget instructions
export function computeUnitLimitFromSimulation(unitsConsumed: number): number {
  return Math.min(1_400_000, Math.ceil(unitsConsumed * 1.2) + 1_000);
}
