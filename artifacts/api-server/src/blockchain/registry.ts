/**
 * Adapter registration — call this once at server startup.
 * Add new adapters here as you wire them in.
 */

import { BlockchainGateway } from "./gateway";
import { ethereumAdapter, bscAdapter, polygonAdapter, baseAdapter, arbitrumAdapter, optimismAdapter, avalancheAdapter } from "./adapters/evm";
import { bitcoinAdapter, litecoinAdapter, dogecoinAdapter } from "./adapters/bitcoin";
import { solanaAdapter } from "./adapters/solana";
import { xrpAdapter, tronAdapter, tonAdapter, aptosAdapter, suiAdapter } from "./adapters/generic";

export function registerAdapters(): void {
  // EVM chains
  BlockchainGateway.register(ethereumAdapter);
  BlockchainGateway.register(bscAdapter);
  BlockchainGateway.register(polygonAdapter);
  BlockchainGateway.register(baseAdapter);
  BlockchainGateway.register(arbitrumAdapter);
  BlockchainGateway.register(optimismAdapter);
  BlockchainGateway.register(avalancheAdapter);

  // Bitcoin family
  BlockchainGateway.register(bitcoinAdapter);
  BlockchainGateway.register(litecoinAdapter);
  BlockchainGateway.register(dogecoinAdapter);

  // Others
  BlockchainGateway.register(solanaAdapter);
  BlockchainGateway.register(xrpAdapter);
  BlockchainGateway.register(tronAdapter);
  BlockchainGateway.register(tonAdapter);
  BlockchainGateway.register(aptosAdapter);
  BlockchainGateway.register(suiAdapter);
}
