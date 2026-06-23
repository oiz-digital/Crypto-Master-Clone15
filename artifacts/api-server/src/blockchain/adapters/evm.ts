/**
 * EVM Adapter — covers Ethereum, BNB Smart Chain, Polygon, Base,
 * Arbitrum, Optimism, Avalanche, and any custom EVM-compatible chain.
 *
 * This is an architecture-ready implementation. It uses JSON-RPC calls
 * directly over HTTP so no heavy web3 library is required at build time.
 * When real node connectivity is wired in, replace the fetch-based RPC
 * calls below with your preferred EVM client (ethers, viem, web3.js).
 */

import type { IBlockchainAdapter, NetworkInfo, AddressValidationResult, GeneratedAddress, TransactionStatus, BroadcastResult } from "../gateway";

async function rpcCall(rpcUrl: string, method: string, params: unknown[] = []): Promise<unknown> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json() as { result?: unknown; error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

function hexToDecimal(hex: string): number {
  return parseInt(hex, 16);
}

function isValidEvmAddress(address: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(address);
}

function toChecksumAddress(address: string): string {
  // Basic EIP-55 checksum placeholder — replace with proper crypto impl in production
  return address.toLowerCase().startsWith("0x")
    ? "0x" + address.slice(2).toLowerCase()
    : address;
}

export class EvmAdapter implements IBlockchainAdapter {
  readonly networkSlug: string;
  readonly name: string;
  readonly networkType = "evm";

  constructor(slug: string, name: string) {
    this.networkSlug = slug;
    this.name = name;
  }

  async getNetworkInfo(rpcUrl: string): Promise<NetworkInfo> {
    const start = Date.now();
    try {
      const [blockHex, gasPriceHex] = await Promise.all([
        rpcCall(rpcUrl, "eth_blockNumber"),
        rpcCall(rpcUrl, "eth_gasPrice"),
      ]);
      return {
        blockHeight: hexToDecimal(blockHex as string),
        gasPrice: BigInt(gasPriceHex as string).toString(),
        latencyMs: Date.now() - start,
        status: "online",
      };
    } catch {
      return { blockHeight: 0, latencyMs: Date.now() - start, status: "offline" };
    }
  }

  async validateAddress(address: string): Promise<AddressValidationResult> {
    if (!isValidEvmAddress(address)) {
      return { isValid: false, error: "Invalid EVM address format" };
    }
    return { isValid: true, normalizedAddress: toChecksumAddress(address) };
  }

  async generateAddress(_config: { rpcUrl: string; hdPath?: string; index?: number }): Promise<GeneratedAddress> {
    // Architecture placeholder — replace with HD wallet derivation (BIP-44)
    // using a crypto library (e.g. ethers.js HDNodeWallet) in production.
    return {
      address: "0x0000000000000000000000000000000000000000",
      hdPath: `m/44'/60'/0'/0/${_config.index ?? 0}`,
    };
  }

  async getTransactionStatus(txHash: string, rpcUrl: string): Promise<TransactionStatus> {
    try {
      const [receipt, tx] = await Promise.all([
        rpcCall(rpcUrl, "eth_getTransactionReceipt", [txHash]),
        rpcCall(rpcUrl, "eth_getTransactionByHash", [txHash]),
      ]) as [Record<string, string> | null, Record<string, string> | null];

      if (!tx) return { txHash, confirmations: 0, status: "pending" };

      const blockHex = await rpcCall(rpcUrl, "eth_blockNumber") as string;
      const currentBlock = hexToDecimal(blockHex);
      const txBlock = tx.blockNumber ? hexToDecimal(tx.blockNumber) : null;
      const confirmations = txBlock ? Math.max(0, currentBlock - txBlock) : 0;

      return {
        txHash,
        blockHeight: txBlock ?? undefined,
        blockHash: tx.blockHash ?? undefined,
        confirmations,
        status: receipt
          ? (receipt.status === "0x1" ? "confirmed" : "failed")
          : txBlock ? "confirming" : "pending",
        from: tx.from,
        to: tx.to ?? undefined,
        amount: tx.value ? BigInt(tx.value).toString() : undefined,
        fee: receipt && tx.gasPrice
          ? (BigInt(receipt.gasUsed) * BigInt(tx.gasPrice)).toString()
          : undefined,
      };
    } catch {
      return { txHash, confirmations: 0, status: "pending" };
    }
  }

  async broadcastTransaction(signedTx: string, rpcUrl: string): Promise<BroadcastResult> {
    try {
      const txHash = await rpcCall(rpcUrl, "eth_sendRawTransaction", [signedTx]) as string;
      return { txHash, success: true };
    } catch (e) {
      return { txHash: "", success: false, error: (e as Error).message };
    }
  }

  async getGasPrice(rpcUrl: string): Promise<string> {
    try {
      const hex = await rpcCall(rpcUrl, "eth_gasPrice") as string;
      return BigInt(hex).toString();
    } catch {
      return "0";
    }
  }

  async getBalance(address: string, rpcUrl: string, options?: { contractAddress?: string }): Promise<string> {
    try {
      if (options?.contractAddress) {
        // ERC-20 balanceOf(address) call data
        const data = "0x70a08231000000000000000000000000" + address.slice(2).padStart(64, "0");
        const hex = await rpcCall(rpcUrl, "eth_call", [
          { to: options.contractAddress, data },
          "latest",
        ]) as string;
        return BigInt(hex).toString();
      }
      const hex = await rpcCall(rpcUrl, "eth_getBalance", [address, "latest"]) as string;
      return BigInt(hex).toString();
    } catch {
      return "0";
    }
  }
}

// Pre-registered EVM chain instances
export const ethereumAdapter = new EvmAdapter("ethereum", "Ethereum");
export const bscAdapter = new EvmAdapter("bsc", "BNB Smart Chain");
export const polygonAdapter = new EvmAdapter("polygon", "Polygon");
export const baseAdapter = new EvmAdapter("base", "Base");
export const arbitrumAdapter = new EvmAdapter("arbitrum", "Arbitrum One");
export const optimismAdapter = new EvmAdapter("optimism", "Optimism");
export const avalancheAdapter = new EvmAdapter("avalanche", "Avalanche C-Chain");
