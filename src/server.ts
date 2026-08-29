import { createApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const TICK_MS = Number(process.env.BUILD_TICK_MS ?? 900);

const { app, store } = createApp();

// Drive running pipelines forward on a fixed cadence so the dashboard can poll progress.
const timer = setInterval(() => store.tick(), TICK_MS);
timer.unref();

const server = app.listen(PORT, HOST, () => {
  console.log(`Agentic Build listening on http://${HOST}:${PORT}`);
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}, shutting down...`);
  clearInterval(timer);
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
