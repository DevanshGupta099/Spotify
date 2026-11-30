import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";

import connectDb, { isDbConnected } from "./database/db.js";
import userRoutes from "./routes/userRoutes.js";
import songRoutes from "./routes/songRoutes.js";
import discoverRoutes from "./routes/discoverRoutes.js";
import { configureCloudinary } from "./utils/cloudinary.js";
import { ensureInitialCatalog } from "./services/audiusService.js";
import { apiNotFoundHandler, errorHandler } from "./middlewares/errorHandler.js";

dotenv.config();
configureCloudinary();

export const createApp = () => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get("/api/health", (req, res) => {
    res.json({
      status: isDbConnected() ? "ok" : "degraded",
      db: isDbConnected(),
      uptime: Math.floor(process.uptime()),
    });
  });

  app.use("/api/user", userRoutes);
  app.use("/api/song", songRoutes);
  app.use("/api/discover", discoverRoutes);

  app.use("/api", apiNotFoundHandler);

  const rootDir = path.resolve();
  const distDir = path.join(rootDir, "frontend", "dist");
  const indexHtmlPath = path.join(distDir, "index.html");

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
  }

  app.use((req, res) => {
    if (fs.existsSync(indexHtmlPath)) {
      return res.sendFile(indexHtmlPath);
    }
    return res.status(200).json({
      message: "Spotify Web API is running. Run 'npm run build' or start Vite dev server.",
    });
  });

  app.use(errorHandler);
  return app;
};

const currentFile = fileURLToPath(import.meta.url);
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === currentFile;

if (isDirectRun) {
  const port = process.env.PORT || 5000;
  connectDb().then(() => {
    const app = createApp();
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
      ensureInitialCatalog();
    });
  });
}
