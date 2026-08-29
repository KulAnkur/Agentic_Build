import express, { type Express, type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BuildStore } from "./buildStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

export interface AppContext {
  app: Express;
  store: BuildStore;
}

export function createApp(store: BuildStore = new BuildStore()): AppContext {
  const app = express();
  const startedAt = Date.now();

  app.use(express.json());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/builds", (_req: Request, res: Response) => {
    res.json({ builds: store.list() });
  });

  app.post("/api/builds", (req: Request, res: Response) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const branch =
      typeof req.body?.branch === "string" && req.body.branch.trim()
        ? req.body.branch.trim()
        : "main";

    if (!name) {
      res.status(400).json({ error: "A non-empty 'name' is required." });
      return;
    }

    const build = store.create(name, branch);
    res.status(201).json({ build });
  });

  app.get("/api/builds/:id", (req: Request, res: Response) => {
    const build = store.get(req.params.id);
    if (!build) {
      res.status(404).json({ error: "Build not found." });
      return;
    }
    res.json({ build });
  });

  app.post("/api/builds/:id/run", (req: Request, res: Response) => {
    const build = store.start(req.params.id);
    if (!build) {
      res.status(404).json({ error: "Build not found." });
      return;
    }
    res.json({ build });
  });

  app.use(express.static(PUBLIC_DIR));

  return { app, store };
}
