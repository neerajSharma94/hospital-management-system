import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./lib/db.js";
import { logger } from "./lib/logger.js";

async function main() {
    await connectDatabase(env.MONGO_URI);
    const server = createApp().listen(env.PORT, () => {
        logger.info(`API listening on http://localhost:${env.PORT} (docs at /api/docs)`);
    });

    const shutdown = (signal: string) => {
        logger.info(`${signal} received, shutting down`);
        server.close(async () => {
            await disconnectDatabase();
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000).unref();
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err: unknown) => {
    logger.fatal({ err }, "Failed to start server");
    process.exit(1);
});
