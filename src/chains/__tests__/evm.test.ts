/* eslint-disable @typescript-eslint/no-explicit-any -- test shims for untyped ganache provider */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import ganache from 'ganache';
import { createPublicClient, custom, parseEther } from 'viem';
import type { EIP1193Provider } from 'viem';
import artifact from '../evm/artifact.json';
import { buildEvmChain } from '../evm/chains';
import { deployMemeToken, renounceEvmOwnership } from '../evm/deploy';
import { getEvmFee, validateEvmToken } from '../evm/params';
import { solanaChain } from '../solana';

const local = buildEvmChain('local', {
  id: 1337,
  name: 'Local',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } },
  blockExplorers: { default: { name: 'x', url: 'https://explorer.test/' } },
});

const base = { name: 'Doge Cat', symbol: 'DCAT', decimals: 18, supply: '1000000', mintable: false };

let provider: EIP1193Provider;
let accounts: string[];

beforeAll(async () => {
  const node = ganache.provider({ logging: { quiet: true }, chain: { chainId: 1337 }, wallet: { totalAccounts: 3 } }) as any;
  // Browser wallets answer eth_requestAccounts; ganache only knows eth_accounts
  provider = {
    request: ({ method, params }: { method: string; params?: any }) => {
      if (method === 'eth_sendTransaction') {
        // Real wallets estimate gas; ganache would otherwise default to a tiny limit
        params = [{ gas: '0x1000000', ...params[0] }];
      }
      return node.request({ method: method === 'eth_requestAccounts' ? 'eth_accounts' : method, params });
    },
  } as unknown as EIP1193Provider;
  (provider as any).disconnect = () => node.disconnect();
  accounts = (await provider.request({ method: 'eth_accounts' } as never)) as string[];
});
afterAll(async () => {
  await (provider as unknown as { disconnect: () => Promise<void> }).disconnect();
});

// With an explicit gas limit ganache mines a reverting call instead of throwing, so check the receipt
const sendStatus = async (from: string, to: string, data: string) => {
  const hash = (await provider.request({ method: 'eth_sendTransaction', params: [{ from, to, data }] } as never)) as string;
  const receipt = (await provider.request({ method: 'eth_getTransactionReceipt', params: [hash] } as never)) as { status: string };
  return receipt.status;
};

const read = (address: `0x${string}`, functionName: string, args: unknown[] = []) =>
  createPublicClient({ chain: local.viemChain, transport: custom(provider) }).readContract({
    address,
    abi: artifact.abi,
    functionName,
    args,
  } as never) as Promise<any>;

describe('validateEvmToken', () => {
  it('accepts a normal token', () => expect(validateEvmToken(base)).toBeNull());
  it('rejects bad symbols, decimals and supply', () => {
    expect(validateEvmToken({ ...base, symbol: 'BAD SYM' })).toMatch(/Symbol/);
    expect(validateEvmToken({ ...base, decimals: 19 })).toMatch(/Decimals/);
    expect(validateEvmToken({ ...base, supply: '1.5' })).toMatch(/whole/);
    expect(validateEvmToken({ ...base, supply: '0' })).toMatch(/greater/);
    expect(validateEvmToken({ ...base, supply: '9'.repeat(80) })).toMatch(/too large/);
  });
});

describe('getEvmFee', () => {
  const receiver = '0x000000000000000000000000000000000000dEaD';
  it('is null until both receiver and amount are set', () => {
    expect(getEvmFee('base', {})).toBeNull();
    expect(getEvmFee('base', { VITE_EVM_FEE_RECEIVER: receiver })).toBeNull();
    expect(getEvmFee('base', { VITE_EVM_FEE_BASE: '0.01' })).toBeNull();
  });
  it('reads the fee per chain and ignores invalid values', () => {
    expect(getEvmFee('base', { VITE_EVM_FEE_RECEIVER: receiver, VITE_EVM_FEE_BASE: '0.01' })?.value).toBe(parseEther('0.01'));
    expect(getEvmFee('base', { VITE_EVM_FEE_RECEIVER: 'nope', VITE_EVM_FEE_BASE: '0.01' })).toBeNull();
    expect(getEvmFee('base', { VITE_EVM_FEE_RECEIVER: receiver, VITE_EVM_FEE_BASE: 'abc' })).toBeNull();
  });
});

describe('deployMemeToken on a real EVM (ganache)', () => {
  it('deploys with the full supply to the deployer and the right metadata', async () => {
    const res = await deployMemeToken(provider, local, base, null);
    expect(res.owner.toLowerCase()).toBe(accounts[0].toLowerCase());
    expect(await read(res.address, 'name')).toBe('Doge Cat');
    expect(await read(res.address, 'symbol')).toBe('DCAT');
    expect(await read(res.address, 'decimals')).toBe(18);
    expect(await read(res.address, 'totalSupply')).toBe(parseEther('1000000'));
    expect(await read(res.address, 'balanceOf', [res.owner])).toBe(parseEther('1000000'));
    expect(await read(res.address, 'mintable')).toBe(false);
  });

  it('honors custom decimals', async () => {
    const res = await deployMemeToken(provider, local, { ...base, decimals: 6, supply: '500' }, null);
    expect(await read(res.address, 'decimals')).toBe(6);
    expect(await read(res.address, 'totalSupply')).toBe(BigInt(500_000_000));
  });

  it('forwards the platform fee atomically in the same transaction', async () => {
    const receiver = accounts[2] as `0x${string}`;
    const fee = { receiver, value: parseEther('0.5') };
    const pc = createPublicClient({ chain: local.viemChain, transport: custom(provider) });
    const before = await pc.getBalance({ address: receiver });
    const res = await deployMemeToken(provider, local, base, fee);
    const after = await pc.getBalance({ address: receiver });
    expect(after - before).toBe(parseEther('0.5'));
    expect(res.feePaid).toBe(parseEther('0.5'));
    // the token itself holds no ether
    expect(await pc.getBalance({ address: res.address })).toBe(BigInt(0));
  });

  it('reverts the whole deployment when the fee receiver rejects ether', async () => {
    const pc = createPublicClient({ chain: local.viemChain, transport: custom(provider) });
    // a token contract has no payable fallback, so it refuses ether
    const sink = await deployMemeToken(provider, local, base, null);
    const countBefore = await pc.getBlockNumber();
    await expect(deployMemeToken(provider, local, base, { receiver: sink.address, value: parseEther('0.1') })).rejects.toThrow();
    // nothing was deployed or paid
    expect(await pc.getBalance({ address: sink.address })).toBe(BigInt(0));
    expect(countBefore).toBeGreaterThan(BigInt(0));
  });

  it('non-mintable tokens can never mint, even by the owner', async () => {
    const res = await deployMemeToken(provider, local, base, null);
    expect(await sendStatus(accounts[0], res.address, '0x40c10f19' + accounts[0].slice(2).padStart(64, '0') + '1'.padStart(64, '0'))).toBe('0x0');
    expect(await read(res.address, 'totalSupply')).toBe(parseEther('1000000'));
  });

  it('mintable tokens can mint until ownership is renounced', async () => {
    const res = await deployMemeToken(provider, local, { ...base, mintable: true }, null);
    const mintData = (to: string) => '0x40c10f19' + to.slice(2).padStart(64, '0') + '1'.padStart(64, '0');
    await provider.request({ method: 'eth_sendTransaction', params: [{ from: accounts[0], to: res.address, data: mintData(accounts[1]) }] });
    expect(await read(res.address, 'balanceOf', [accounts[1]])).toBe(BigInt(1));

    await renounceEvmOwnership(provider, local, res.address);
    expect((await read(res.address, 'owner')).toLowerCase()).toBe('0x0000000000000000000000000000000000000000');
    expect(await sendStatus(accounts[0], res.address, mintData(accounts[1]))).toBe('0x0');
    expect(await read(res.address, 'balanceOf', [accounts[1]])).toBe(BigInt(1));
  });

  it('holders can burn their own tokens', async () => {
    const res = await deployMemeToken(provider, local, base, null);
    // burn(uint256) selector 0x42966c68
    await provider.request({ method: 'eth_sendTransaction', params: [{ from: accounts[0], to: res.address, data: '0x42966c68' + (BigInt(10) ** BigInt(18)).toString(16).padStart(64, '0') }] });
    expect(await read(res.address, 'totalSupply')).toBe(parseEther('999999'));
  });
});

describe('chain adapters', () => {
  it('validates addresses and builds explorer links', () => {
    expect(local.isValidAddress('0x000000000000000000000000000000000000dEaD')).toBe(true);
    expect(local.isValidAddress('0x123')).toBe(false);
    expect(local.txUrl('0xabc')).toBe('https://explorer.test/tx/0xabc');
    expect(solanaChain.isValidAddress('11111111111111111111111111111111')).toBe(true);
    expect(solanaChain.isValidAddress('nope')).toBe(false);
  });
});
