import http from "http";
import app from "./app";
import { logger } from "./lib/logger";
import { initEngine, stopEngine } from "./engine";
import { wsGateway } from "./ws/ws-gateway";
import { registerAdapters } from "./blockchain/registry";
import { registerWorkers } from "./queue/workers";
import { startScheduler, stopScheduler } from "./scheduler/scheduler";
import { startPriceSimulator, stopPriceSimulator } from "./engine/price-simulator";

const rawPort = process.env["PORT"];
if (!rawPort) throw new Error("PORT environment variable is required but was not provided.");
const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT value: "${rawPort}"`);

const server = http.createServer(app);

// Attach WebSocket gateway to the HTTP server
wsGateway.attach(server);

// Graceful shutdown
function shutdown() {
  logger.info("Shutting down…");
  stopPriceSimulator();
  stopEngine();
  stopScheduler();
  wsGateway.stop();
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Register blockchain adapters
registerAdapters();

// Register background workers & start scheduler
registerWorkers();
startScheduler();

// Start engine then listen
initEngine()
  .then(() => {
    startPriceSimulator(3000);
    server.listen(port, () => {
      logger.info({ port }, "Server listening");
    });
    server.on("error", (err) => {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    });
  })
  .catch((err) => {
    logger.error({ err }, "Engine initialization failed");
    process.exit(1);
  });
