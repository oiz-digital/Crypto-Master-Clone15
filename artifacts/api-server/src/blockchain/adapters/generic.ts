/**
 * Generic / Passthrough Adapter
 * Used for networks that don't yet have a dedicated adapter (XRP, Tron, TON,
 * Aptos, Sui, Cosmos, etc.) or for custom chains.
 *
 * It returns sensible defaults / "architecture-ready" placeholders so the
 * rest of the system can function even when real RPC is not wired in.
 * Replace each method body with the chain-specific SDK when ready.
 */

import type { IBlockchainAdapter, NetworkInfo, AddressValidationResult, GeneratedAddress, TransactionStatus, BroadcastResult } from "../gateway";

export class GenericAdapter implements IBlockchainAdapter {
  readonly networkSlug: string;
  readonly name: string;
  readonly networkType: string;
  private readonly addressRegex: RegExp | null;

  constructor(slug: string, name: string, networkType: string, addressRegex?: RegExp) {
    this.networkSlug = slug;
    this.name = name;
    this.networkType = networkType;
    this.addressRegex = addressRegex ?? null;
  }

  async getNetworkInfo(_rpcUrl: string): Promise<NetworkInfo> {
    return {
      blockHeight: 0,
      latencyMs: 0,
      status: "unknown" as "online" | "offline" | "degraded",
    };
  }

  async validateAddress(address: string): Promise<AddressValidationResult> {
    if (this.addressRegex) {
      const valid = this.addressRegex.test(address);
      return { isValid: valid, normalizedAddress: valid ? address : undefined, error: valid ? undefined : `Invalid ${this.name} address` };
    }
    // No regex — assume valid (architecture-ready)
    return { isValid: true, normalizedAddress: address };
  }

  async generateAddress(_config: { rpcUrl: string; hdPath?: string; index?: number }): Promise<GeneratedAddress> {
    return { address: "" };
  }

  async getTransactionStatus(txHash: string, _rpcUrl: string): Promise<TransactionStatus> {
    return { txHash, confirmations: 0, status: "pending" };
  }

  async broadcastTransaction(_signedTx: string, _rpcUrl: string): Promise<BroadcastResult> {
    return { txHash: "", success: false, error: `${this.name} broadcast not yet implemented` };
  }

  async getGasPrice(_rpcUrl: string): Promise<string> {
    return "0";
  }

  async getBalance(_address: string, _rpcUrl: string): Promise<string> {
    return "0";
  }
}

// XRP — r... addresses, 25-34 chars base58
export const xrpAdapter = new GenericAdapter("xrp", "XRP Ledger", "xrp", /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/);

// Tron — T... addresses, 34 chars base58
export const tronAdapter = new GenericAdapter("tron", "Tron", "tron", /^T[1-9A-HJ-NP-Za-km-z]{33}$/);

// TON — EQ... / UQ... base64url
export const tonAdapter = new GenericAdapter("ton", "TON", "ton", /^(EQ|UQ)[a-zA-Z0-9_-]{46}$/);

// Aptos — 0x... 64-char hex
export const aptosAdapter = new GenericAdapter("aptos", "Aptos", "aptos", /^0x[0-9a-fA-F]{64}$/);

// Sui — 0x... 64-char hex
export const suiAdapter = new GenericAdapter("sui", "Sui", "sui", /^0x[0-9a-fA-F]{64}$/);
