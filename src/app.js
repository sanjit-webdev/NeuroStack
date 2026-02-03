import express from "express";
import requestLogger from "./middlewares/requestLogger.js";
import errorHandler from "./middlewares/error.middleware.js";
import notFound from "./middlewares/notFound.js";
import userRoutes from "./modules/users/user.routes.js";
import multiLlmCoreRoutes from "./modules/multi-llm-core/multi.llm.core.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import { createRateLimiter } from "./middlewares/rateLimiter.js";
import helmet from "helmet";
// import path from 'path';
// import { fileURLToPath } from 'url';

const app = express();
app.use(helmet());

// 1. Dynamic Versioning from ENV
const API_VERSION = process.env.API_VERSION || 'v1';
const API_PREFIX = `/api/${API_VERSION}`;

// 2. Static Configuration
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// const publicPath = path.join(__dirname, '../public');

// 3. Middleware
app.use(express.json());
app.use(requestLogger);
// app.use(express.static(publicPath));

const globalLimiter = createRateLimiter({ windowMs: 60_000, max: 1000 });
app.use("/api/", globalLimiter);

// 4. Dynamic Routes
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/multi-llm-core`, multiLlmCoreRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);

// 5. Health Check
app.get("/health", (_, res) => {
  res.json({ 
    status: "ok", 
    api_version: API_VERSION,
    prefix: API_PREFIX,
    uptime: process.uptime() 
  });
});

// 6. Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;