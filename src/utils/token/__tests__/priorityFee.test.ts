import { describe, expect, it } from 'vitest';
import {
  computeBudgetInstructions,
  computeUnitLimitFromSimulation,
  estimatePriorityFeeSol,
  priorityFeeLamports,
} from '../priorityFee';
import { describeSimulationFailure } from '../simulate';

describe('priority fee', () => {
  it('is free at the standard level and adds no instructions', () => {
    expect(priorityFeeLamports('none', 100_000)).toBe(0);
    expect(priorityFeeLamports(undefined, 100_000)).toBe(0);
    expect(computeBudgetInstructions('none', 100_000)).toEqual([]);
  });

  it('computes lamports from price * units, rounded up', () => {
    // 100_000 micro-lamports * 100_000 units / 1e6 = 10_000 lamports
    expect(priorityFeeLamports('fast', 100_000)).toBe(10_000);
    expect(priorityFeeLamports('turbo', 100_000)).toBe(100_000);
    expect(priorityFeeLamports('fast', 1)).toBe(1);
  });

  it('adds limit then price instructions for paid levels', () => {
    expect(computeBudgetInstructions('fast', 90_000)).toHaveLength(2);
  });

  it('keeps the estimate small and in SOL', () => {
    expect(estimatePriorityFeeSol('fast')).toBeCloseTo(0.000012, 6);
    expect(estimatePriorityFeeSol('turbo')).toBeLessThan(0.001);
  });

  it('adds headroom to the simulated units and caps at the network maximum', () => {
    expect(computeUnitLimitFromSimulation(100_000)).toBe(121_000);
    expect(computeUnitLimitFromSimulation(5_000_000)).toBe(1_400_000);
  });
});

describe('describeSimulationFailure', () => {
  it('explains an empty wallet', () => {
    expect(describeSimulationFailure('AccountNotFound', null)).toMatch(/no SOL/);
  });

  it('explains insufficient funds from logs', () => {
    expect(describeSimulationFailure({ InstructionError: [0, 'Custom'] }, ['Transfer: insufficient lamports 5, need 10'])).toMatch(
      /Not enough SOL/
    );
  });

  it('falls back to the raw error', () => {
    expect(describeSimulationFailure({ InstructionError: [2, { Custom: 9 }] }, [])).toMatch(/would fail on-chain/);
  });
});
