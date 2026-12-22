import { isAddress } from 'viem';
import { arbitrum, base, bsc, mainnet, polygon } from 'viem/chains';
import type { Chain } from 'viem';
import type { ChainAdapter } from '../types';

export interface EvmChainConfig extends ChainAdapter {
  family: 'evm';
  viemChain: Chain;
}

const make = (key: string, viemChain: Chain): EvmChainConfig => {
  const explorer = (viemChain.blockExplorers?.default.url ?? '').replace(/\/$/, '');
  return {
    key,
    family: 'evm',
    name: viemChain.name,
    nativeSymbol: viemChain.nativeCurrency.symbol,
    viemChain,
    isValidAddress: (address) => isAddress(address),
    addressUrl: (address) => `${explorer}/address/${address}`,
    txUrl: (hash) => `${explorer}/tx/${hash}`,
  };
};

export const EVM_CHAINS: EvmChainConfig[] = [
  make('ethereum', mainnet),
  make('base', base),
  make('bnb', bsc),
  make('polygon', polygon),
  make('arbitrum', arbitrum),
];

export const getEvmChain = (key: string): EvmChainConfig | undefined => EVM_CHAINS.find((c) => c.key === key);

export const buildEvmChain = make;
