/**
 * Solana Adapter — uses Solana JSON-RPC.
 * Architecture-ready; replace placeholder address generation with proper
 * Ed25519 / BIP-44 derivation using @solana/web3.js in production.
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

function isValidSolanaAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
}

export class SolanaAdapter implements IBlockchainAdapter {
  readonly networkSlug = "solana";
  readonly name = "Solana";
  readonly networkType = "solana";

  async getNetworkInfo(rpcUrl: string): Promise<NetworkInfo> {
    const start = Date.now();
    try {
      const [slot, feeInfo] = await Promise.all([
        rpcCall(rpcUrl, "getSlot"),
        rpcCall(rpcUrl, "getFeeForMessage", ["AQABAgIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEBAQAA"]),
      ]);
      const feeResult = feeInfo as { value?: number };
      return {
        blockHeight: slot as number,
        gasPrice: String(feeResult.value ?? 5000),
        latencyMs: Date.now() - start,
        status: "online",
      };
    } catch {
      return { blockHeight: 0, latencyMs: Date.now() - start, status: "offline" };
    }
  }

  async validateAddress(address: string): Promise<AddressValidationResult> {
    if (!isValidSolanaAddress(address)) {
      return { isValid: false, error: "Invalid Solana address (base58 public key expected)" };
    }
    return { isValid: true, normalizedAddress: address };
  }

  async generateAddress(_config: { rpcUrl: string; hdPath?: string; index?: number }): Promise<GeneratedAddress> {
    // Architecture placeholder — use BIP-44 m/44'/501'/account'/change' with @solana/web3.js
    return {
      address: "11111111111111111111111111111111",
      hdPath: `m/44'/501'/0'/${_config.index ?? 0}'`,
    };
  }

  async getTransactionStatus(txHash: string, rpcUrl: string): Promise<TransactionStatus> {
    try {
      const tx = await rpcCall(rpcUrl, "getTransaction", [txHash, { encoding: "json", commitment: "confirmed" }]) as Record<string, unknown> | null;
      if (!tx) return { txHash, confirmations: 0, status: "pending" };
      const err = (tx.meta as Record<string, unknown>)?.err;
      return {
        txHash,
        blockHeight: tx.slot as number,
        confirmations: 1,
        status: err ? "failed" : "confirmed",
        timestamp: tx.blockTime ? new Date((tx.blockTime as number) * 1000) : undefined,
      };
    } catch {
      return { txHash, confirmations: 0, status: "pending" };
    }
  }

  async broadcastTransaction(signedTx: string, rpcUrl: string): Promise<BroadcastResult> {
    try {
      const txHash = await rpcCall(rpcUrl, "sendTransaction", [signedTx, { encoding: "base64" }]) as string;
      return { txHash, success: true };
    } catch (e) {
      return { txHash: "", success: false, error: (e as Error).message };
    }
  }

  async getGasPrice(rpcUrl: string): Promise<string> {
    try {
      const fees = await rpcCall(rpcUrl, "getRecentBlockhash") as { feeCalculator?: { lamportsPerSignature: number } };
      return String(fees.feeCalculator?.lamportsPerSignature ?? 5000);
    } catch {
      return "5000";
    }
  }

  async getBalance(address: string, rpcUrl: string): Promise<string> {
    try {
      const result = await rpcCall(rpcUrl, "getBalance", [address]) as { value: number };
      return String(result.value);
    } catch {
      return "0";
    }
  }
}

export const solanaAdapter = new SolanaAdapter();
