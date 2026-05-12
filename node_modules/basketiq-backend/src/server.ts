import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { compareRouter } from "./routes/compareRoutes.js";
import { config } from "./utils/config.js";
import { logger } from "./utils/logger.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.resolve(__dirname, "../../frontend/dist");

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 45,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok", time: new Date().toISOString() });
});

app.use("/api", compareRouter);

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

function startServer(port: number, retriesLeft = 5): void {
  const server = http.createServer(app);

  server.once("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE" && retriesLeft > 0) {
      const nextPort = port + 1;
      logger.warn(`Port ${port} is busy. Retrying on ${nextPort}...`);
      startServer(nextPort, retriesLeft - 1);
      return;
    }

    logger.error(`Backend failed to start: ${error.message}`);
    process.exit(1);
  });

  server.listen(port, () => {
    const address = server.address() as AddressInfo | null;
    const actualPort = address?.port ?? port;
    logger.info(`Backend listening on http://localhost:${actualPort}`);
  });
}

startServer(config.PORT);
