import { createPublicClient, createWalletClient, custom } from 'viem';
import type { EIP1193Provider } from 'viem';
import artifact from './artifact.json';
import type { EvmChainConfig } from './chains';
import { EvmTokenInput, getEvmFee, toRawSupply, validateEvmToken } from './params';

export interface EvmDeployResult {
  address: `0x${string}`;
  txHash: `0x${string}`;
  owner: `0x${string}`;
  feePaid: bigint;
}

const ZERO = '0x0000000000000000000000000000000000000000' as const;

const hexChainId = (id: number) => `0x${id.toString(16)}`;

/** Ask the wallet to move to the chain, adding it first when the wallet does not know it. */
export const ensureChain = async (provider: EIP1193Provider, chain: EvmChainConfig): Promise<void> => {
  const current = (await provider.request({ method: 'eth_chainId' } as never)) as string;
  if (parseInt(current, 16) === chain.viemChain.id) return;
  try {
    await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hexChainId(chain.viemChain.id) }] });
  } catch (err) {
    if ((err as { code?: number }).code !== 4902) throw err;
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: hexChainId(chain.viemChain.id),
          chainName: chain.viemChain.name,
          nativeCurrency: chain.viemChain.nativeCurrency,
          rpcUrls: chain.viemChain.rpcUrls.default.http,
          blockExplorerUrls: chain.viemChain.blockExplorers ? [chain.viemChain.blockExplorers.default.url] : undefined,
        },
      ],
    });
  }
};

/**
 * Deploys the audited-library ERC-20 from the connected wallet. The platform fee (if configured) is
 * sent as the deployment value and forwarded by the constructor, so fee and token succeed or fail together.
 */
export const deployMemeToken = async (
  provider: EIP1193Provider,
  chain: EvmChainConfig,
  input: EvmTokenInput,
  fee: ReturnType<typeof getEvmFee> = getEvmFee(chain.key)
): Promise<EvmDeployResult> => {
  const problem = validateEvmToken(input);
  if (problem) throw new Error(problem);

  await ensureChain(provider, chain);
  const transport = custom(provider);
  const walletClient = createWalletClient({ chain: chain.viemChain, transport });
  const publicClient = createPublicClient({ chain: chain.viemChain, transport });

  const [account] = await walletClient.requestAddresses();
  if (!account) throw new Error('No account is connected.');

  const txHash = await walletClient.deployContract({
    chain: chain.viemChain,
    abi: artifact.abi,
    bytecode: artifact.bytecode as `0x${string}`,
    account,
    args: [
      input.name.trim(),
      input.symbol.trim(),
      input.decimals,
      toRawSupply(input),
      account,
      input.mintable,
      fee ? fee.receiver : ZERO,
    ],
    value: fee ? fee.value : BigInt(0),
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== 'success' || !receipt.contractAddress) throw new Error('The deployment transaction failed.');
  return { address: receipt.contractAddress, txHash, owner: account, feePaid: fee ? fee.value : BigInt(0) };
};

/** Gives up owner powers forever (no more minting). Irreversible. */
export const renounceEvmOwnership = async (
  provider: EIP1193Provider,
  chain: EvmChainConfig,
  token: `0x${string}`
): Promise<`0x${string}`> => {
  await ensureChain(provider, chain);
  const transport = custom(provider);
  const walletClient = createWalletClient({ chain: chain.viemChain, transport });
  const publicClient = createPublicClient({ chain: chain.viemChain, transport });
  const [account] = await walletClient.requestAddresses();
  const hash = await walletClient.writeContract({ chain: chain.viemChain, address: token, abi: artifact.abi, functionName: 'renounceOwnership', account, args: [] });
  await publicClient.waitForTransactionReceipt({ hash });
  return hash;
};
