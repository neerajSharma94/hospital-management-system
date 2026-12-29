import type { ErrorRequestHandler, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { HttpError } from "../lib/http-error.js";
import { logger } from "../lib/logger.js";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
    next(HttpError.notFound(`Route ${req.method} ${req.path} not found`));
};

function isDuplicateKeyError(err: unknown): err is { code: number; keyValue?: Record<string, unknown> } {
    return typeof err === "object" && err !== null && (err as { code?: unknown }).code === 11000;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
    let status = 500;
    let message = "Internal server error";
    let details: unknown;

    if (err instanceof HttpError) {
        ({ status, message, details } = err);
    } else if (err instanceof ZodError) {
        status = 400;
        message = "Validation failed";
        details = err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    } else if (err instanceof jwt.TokenExpiredError) {
        status = 401;
        message = "Session expired, please log in again";
    } else if (err instanceof jwt.JsonWebTokenError) {
        status = 401;
        message = "Invalid token";
    } else if (err instanceof mongoose.Error.CastError) {
        status = 400;
        message = `Invalid value for ${err.path}`;
    } else if (isDuplicateKeyError(err)) {
        status = 409;
        const field = Object.keys(err.keyValue ?? {})[0] ?? "field";
        message = `A record with this ${field} already exists`;
    } else if (err instanceof SyntaxError && "body" in err) {
        status = 400;
        message = "Malformed JSON body";
    }

    if (status >= 500) {
        logger.error({ err, path: req.path }, "Unhandled error");
    }

    res.status(status).json({ error: { message, ...(details !== undefined && { details }) } });
};
