/**
 * Bitcoin-family Adapter — covers Bitcoin, Litecoin, Dogecoin.
 * Uses Bitcoin Core / LTC Core / DOGE Core RPC JSON-RPC interface.
 * Architecture-ready: replace placeholder methods with real RPC auth in production.
 */

import type { IBlockchainAdapter, NetworkInfo, AddressValidationResult, GeneratedAddress, TransactionStatus, BroadcastResult } from "../gateway";

async function rpcCall(rpcUrl: string, method: string, params: unknown[] = []): Promise<unknown> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "1.0", id: "zebvix", method, params }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json() as { result?: unknown; error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

function isValidBitcoinAddress(address: string): boolean {
  // Covers P2PKH (1...), P2SH (3...), bech32 (bc1...)
  return /^(1|3|bc1)[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address);
}

function isValidLitecoinAddress(address: string): boolean {
  return /^[LMltc][a-zA-HJ-NP-Z0-9]{26,33}$/.test(address) ||
    /^ltc1[a-z0-9]{39,59}$/.test(address);
}

function isValidDogeAddress(address: string): boolean {
  return /^D[a-zA-HJ-NP-Z0-9]{33}$/.test(address);
}

export class BitcoinFamilyAdapter implements IBlockchainAdapter {
  readonly networkSlug: string;
  readonly name: string;
  readonly networkType = "bitcoin";
  private readonly validateFn: (addr: string) => boolean;

  constructor(slug: string, name: string, validateFn: (addr: string) => boolean) {
    this.networkSlug = slug;
    this.name = name;
    this.validateFn = validateFn;
  }

  async getNetworkInfo(rpcUrl: string): Promise<NetworkInfo> {
    const start = Date.now();
    try {
      const info = await rpcCall(rpcUrl, "getblockchaininfo") as Record<string, unknown>;
      return {
        blockHeight: info.blocks as number,
        latencyMs: Date.now() - start,
        status: "online",
        version: String(info.version ?? ""),
      };
    } catch {
      return { blockHeight: 0, latencyMs: Date.now() - start, status: "offline" };
    }
  }

  async validateAddress(address: string): Promise<AddressValidationResult> {
    if (!this.validateFn(address)) {
      return { isValid: false, error: `Invalid ${this.name} address format` };
    }
    return { isValid: true, normalizedAddress: address };
  }

  async generateAddress(_config: { rpcUrl: string; hdPath?: string; index?: number }): Promise<GeneratedAddress> {
    // Architecture placeholder — use BIP-44 HD derivation (bitcoinjs-lib) in production
    return {
      address: "1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf",
      hdPath: `m/44'/0'/0'/0/${_config.index ?? 0}`,
    };
  }

  async getTransactionStatus(txHash: string, rpcUrl: string): Promise<TransactionStatus> {
    try {
      const tx = await rpcCall(rpcUrl, "getrawtransaction", [txHash, true]) as Record<string, unknown>;
      const confirmations = (tx.confirmations as number) ?? 0;
      return {
        txHash,
        blockHeight: tx.blockindex as number | undefined,
        blockHash: tx.blockhash as string | undefined,
        confirmations,
        status: confirmations >= 6 ? "confirmed" : confirmations > 0 ? "confirming" : "pending",
        timestamp: tx.time ? new Date((tx.time as number) * 1000) : undefined,
      };
    } catch {
      return { txHash, confirmations: 0, status: "pending" };
    }
  }

  async broadcastTransaction(signedTx: string, rpcUrl: string): Promise<BroadcastResult> {
    try {
      const txHash = await rpcCall(rpcUrl, "sendrawtransaction", [signedTx]) as string;
      return { txHash, success: true };
    } catch (e) {
      return { txHash: "", success: false, error: (e as Error).message };
    }
  }

  async getGasPrice(_rpcUrl: string): Promise<string> {
    // Bitcoin uses fee-per-byte, not gas price. Return sat/vB estimate placeholder.
    return "10";
  }

  async getBalance(address: string, rpcUrl: string): Promise<string> {
    try {
      const utxos = await rpcCall(rpcUrl, "listunspent", [0, 9999999, [address]]) as Array<{ amount: number }>;
      const total = utxos.reduce((sum, u) => sum + u.amount, 0);
      return String(Math.round(total * 1e8)); // satoshis
    } catch {
      return "0";
    }
  }
}

export const bitcoinAdapter = new BitcoinFamilyAdapter("bitcoin", "Bitcoin", isValidBitcoinAddress);
export const litecoinAdapter = new BitcoinFamilyAdapter("litecoin", "Litecoin", isValidLitecoinAddress);
export const dogecoinAdapter = new BitcoinFamilyAdapter("dogecoin", "Dogecoin", isValidDogeAddress);
