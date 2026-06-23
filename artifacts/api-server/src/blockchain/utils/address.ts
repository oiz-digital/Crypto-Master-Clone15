/**
 * Address utility helpers — used by deposit/withdraw routes.
 */

import { BlockchainGateway } from "../gateway";

/**
 * Validate a blockchain address via the registered adapter.
 * Falls back to a basic non-empty check when no adapter is registered.
 */
export async function validateAddress(
  networkSlug: string,
  address: string,
  tag?: string
): Promise<{ isValid: boolean; normalizedAddress?: string; error?: string }> {
  if (!address || address.trim().length === 0) {
    return { isValid: false, error: "Address is required" };
  }

  if (BlockchainGateway.has(networkSlug)) {
    const adapter = BlockchainGateway.get(networkSlug)!;
    return adapter.validateAddress(address.trim(), { tag });
  }

  // No adapter registered — basic fallback
  return { isValid: true, normalizedAddress: address.trim() };
}

/**
 * Generate a fresh deposit address via the registered adapter.
 * Returns a placeholder when no adapter or no RPC is configured.
 */
export async function generateDepositAddress(
  networkSlug: string,
  rpcUrl: string,
  index: number
): Promise<{ address: string; tag?: string; hdPath?: string }> {
  if (!BlockchainGateway.has(networkSlug) || !rpcUrl) {
    return { address: "" };
  }
  const adapter = BlockchainGateway.get(networkSlug)!;
  return adapter.generateAddress({ rpcUrl, index });
}
