import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { buildOpenApiDocument } from "./lib/openapi.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { patientRouter } from "./modules/patients/patient.routes.js";
import { userRouter } from "./modules/users/user.routes.js";

export function createApp() {
    const app = express();

    app.disable("x-powered-by");
    app.set("trust proxy", 1);
    app.use(helmet());
    app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
    app.use(express.json({ limit: "100kb" }));
    app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== "test" }));

    app.get("/health", (_req, res) => {
        const database = mongoose.connection.readyState === 1 ? "up" : "down";
        res.status(database === "up" ? 200 : 503).json({ status: database === "up" ? "ok" : "degraded", database });
    });

    const api = express.Router();
    api.use("/auth", authRouter);
    api.use("/users", userRouter);
    api.use("/patients", patientRouter);
    api.use("/dashboard", dashboardRouter);
    app.use("/api/v1", api);

    // Built after the routers are imported, so every route has registered its OpenAPI definition.
    const openApiDocument = buildOpenApiDocument();
    app.get("/api/openapi.json", (_req, res) => {
        res.json(openApiDocument);
    });
    app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument, { customSiteTitle: "HMS API Docs" }));

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
