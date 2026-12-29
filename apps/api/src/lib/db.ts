import mongoose from "mongoose";
import { logger } from "./logger.js";

export async function connectDatabase(uri: string): Promise<void> {
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri);
    logger.info("Connected to MongoDB");
}

export async function disconnectDatabase(): Promise<void> {
    await mongoose.disconnect();
}
