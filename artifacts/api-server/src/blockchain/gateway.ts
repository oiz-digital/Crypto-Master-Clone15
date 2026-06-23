/**
 * Blockchain Gateway — plugin-based adapter registry.
 * Each blockchain network adapter must implement IBlockchainAdapter.
 * Register adapters via BlockchainGateway.register(); the rest of the
 * system calls through the gateway without knowing which adapter is used.
 */

export interface NetworkInfo {
  blockHeight: number;
  gasPrice?: string;
  latencyMs: number;
  status: "online" | "offline" | "degraded";
  version?: string;
}

export interface AddressValidationResult {
  isValid: boolean;
  normalizedAddress?: string;
  error?: string;
}

export interface GeneratedAddress {
  address: string;
  tag?: string;          // XRP destination tag, TON memo, etc.
  hdPath?: string;
  privateKeyEncrypted?: string;
}

export interface TransactionStatus {
  txHash: string;
  blockHeight?: number;
  blockHash?: string;
  confirmations: number;
  status: "pending" | "confirming" | "confirmed" | "failed" | "dropped";
  from?: string;
  to?: string;
  amount?: string;
  fee?: string;
  timestamp?: Date;
  rawTx?: string;
}

export interface BroadcastResult {
  txHash: string;
  success: boolean;
  error?: string;
}

export interface IBlockchainAdapter {
  /** Unique slug matching blockchain_networks.slug */
  readonly networkSlug: string;
  /** Human-readable name */
  readonly name: string;
  /** Supported network type */
  readonly networkType: string;

  /** Check node health and retrieve current block height / gas price */
  getNetworkInfo(rpcUrl: string): Promise<NetworkInfo>;

  /** Validate a blockchain address (and optionally normalize it) */
  validateAddress(address: string, options?: { tag?: string }): Promise<AddressValidationResult>;

  /** Generate a new deposit address (deterministic HD derivation or RPC call) */
  generateAddress(networkConfig: {
    rpcUrl: string;
    hdPath?: string;
    index?: number;
  }): Promise<GeneratedAddress>;

  /** Get current confirmation count for a transaction */
  getTransactionStatus(txHash: string, rpcUrl: string): Promise<TransactionStatus>;

  /** Broadcast a signed transaction */
  broadcastTransaction(signedTx: string, rpcUrl: string): Promise<BroadcastResult>;

  /** Get current native gas price in the network's smallest unit */
  getGasPrice(rpcUrl: string): Promise<string>;

  /** Get address balance for native or token */
  getBalance(
    address: string,
    rpcUrl: string,
    options?: { contractAddress?: string; decimals?: number }
  ): Promise<string>;
}

// ─── Gateway Registry ─────────────────────────────────────────────────────────

class BlockchainGatewayRegistry {
  private adapters = new Map<string, IBlockchainAdapter>();

  register(adapter: IBlockchainAdapter): void {
    this.adapters.set(adapter.networkSlug, adapter);
  }

  get(networkSlug: string): IBlockchainAdapter | undefined {
    return this.adapters.get(networkSlug);
  }

  getOrThrow(networkSlug: string): IBlockchainAdapter {
    const adapter = this.adapters.get(networkSlug);
    if (!adapter) {
      throw new Error(
        `No blockchain adapter registered for network: "${networkSlug}". ` +
        `Available: ${[...this.adapters.keys()].join(", ") || "none"}`
      );
    }
    return adapter;
  }

  listRegistered(): string[] {
    return [...this.adapters.keys()];
  }

  has(networkSlug: string): boolean {
    return this.adapters.has(networkSlug);
  }
}

export const BlockchainGateway = new BlockchainGatewayRegistry();
