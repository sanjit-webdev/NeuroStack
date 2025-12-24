import app from "./app.js";
import dotenv from "dotenv";
import cluster from "node:cluster";
import os from "node:os";

dotenv.config();

const PORT = process.env.PORT || 3000;
const ENV = process.env.NODE_ENV || "development";
const numCPUs = os.cpus().length;

// Graceful shutdown
const handleShutdown = (signal) => {
  console.log(`[${new Date().toISOString()}] Received ${signal}. Shutting down server...`);
  process.exit(0);
};

// Logging
const logServerInfo = () => {
  console.log(`[${new Date().toISOString()}] Server running in ${ENV} mode on port ${PORT}`);
};

// Cluster setup (multi-core support)
if (ENV === "production" && cluster.isPrimary) {
  console.log(`[${new Date().toISOString()}] Primary cluster starting...`);
  for (let i = 0; i < numCPUs; i++) cluster.fork();

  cluster.on("exit", (worker, code, signal) => {
    console.log(`[${new Date().toISOString()}] Worker ${worker.process.pid} died (${signal || code}). Restarting...`);
    cluster.fork();
  });
} else {
  const server = app.listen(PORT, logServerInfo);

  // Process signals
  process.on("SIGINT", () => handleShutdown("SIGINT"));
  process.on("SIGTERM", () => handleShutdown("SIGTERM"));

  // Error handling
  process.on("uncaughtException", (err) => {
    console.error(`[${new Date().toISOString()}] Uncaught Exception:`, err);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    console.error(`[${new Date().toISOString()}] Unhandled Rejection:`, reason);
    process.exit(1);
  });
}
