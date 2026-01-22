import express from "express";
import requestLogger from "./middlewares/requestLogger.js";
import errorHandler from "./middlewares/error.middleware.js";
import notFound from "./middlewares/notFound.js";
import userRoutes from "./modules/users/user.routes.js";
import aleroRoutes from "./modules/alero-ai/alero.routes.js";
import { createRateLimiter } from "./middlewares/rateLimiter.js";
const globalLimiter = createRateLimiter({ windowMs: 60_000, max: 1000 });
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();

app.use(express.json());
app.use(requestLogger);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicPath = path.join(__dirname, '../public');

app.use(express.static(publicPath));

// routes
app.use("/api/users", userRoutes);
app.use("/api/alero", aleroRoutes);

// health check
app.get("/health", (_, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});
app.use(globalLimiter);

// 404 + error handler
app.use(notFound);
app.use(errorHandler);

export default app;
