import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env.js";
import { bearerAuth, errorResponses, registry } from "../../lib/openapi.js";
import { authenticate } from "../../middleware/authenticate.js";
import { userSchema } from "../users/user.schemas.js";
import { changePasswordSchema, loginResponseSchema, loginSchema } from "./auth.schemas.js";
import { changePassword, getCurrentUser, login } from "./auth.service.js";

export const authRouter = Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.LOGIN_RATE_LIMIT,
    // Only failed attempts count, so staff signing in normally are never locked out.
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    message: { error: { message: "Too many login attempts, please try again later" } },
});

authRouter.post("/login", loginLimiter, async (req, res) => {
    res.json(await login(loginSchema.parse(req.body)));
});

authRouter.get("/me", authenticate, async (req, res) => {
    res.json(await getCurrentUser(req.user!.id));
});

authRouter.post("/change-password", authenticate, async (req, res) => {
    await changePassword(req.user!.id, changePasswordSchema.parse(req.body));
    res.status(204).end();
});

registry.registerPath({
    method: "post",
    path: "/auth/change-password",
    tags: ["Auth"],
    security: [{ [bearerAuth.name]: [] }],
    summary: "Change your own password",
    request: { body: { content: { "application/json": { schema: changePasswordSchema } } } },
    responses: { 204: { description: "Password changed" }, 400: errorResponses[400], 401: errorResponses[401] },
});

registry.registerPath({
    method: "post",
    path: "/auth/login",
    tags: ["Auth"],
    summary: "Log in with username and password",
    request: { body: { content: { "application/json": { schema: loginSchema } } } },
    responses: {
        200: { description: "JWT and user profile", content: { "application/json": { schema: loginResponseSchema } } },
        400: errorResponses[400],
        401: errorResponses[401],
        429: { description: "Too many login attempts" },
    },
});

registry.registerPath({
    method: "get",
    path: "/auth/me",
    tags: ["Auth"],
    security: [{ [bearerAuth.name]: [] }],
    summary: "Get the logged-in user",
    responses: {
        200: { description: "Current user", content: { "application/json": { schema: userSchema } } },
        401: errorResponses[401],
    },
});
