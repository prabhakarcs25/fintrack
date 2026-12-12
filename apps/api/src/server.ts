import { createApp } from "./app";
import { env } from "./config/env";
import { connectDb, disconnectDb } from "./config/db";
import { logger } from "./lib/logger";

async function main() {
  await connectDb();

  const server = createApp().listen(env.PORT, () => {
    logger.info(`FinTrack API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  logger.fatal({ err }, "Failed to start");
  process.exit(1);
});
