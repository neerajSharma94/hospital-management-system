import { Router } from "express";
import { bearerAuth, errorResponses, registry } from "../../lib/openapi.js";
import { authenticate } from "../../middleware/authenticate.js";
import { getDashboard } from "./dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.get("/", authenticate, async (req, res) => {
    res.json(await getDashboard(req.user!));
});

registry.registerPath({
    method: "get",
    path: "/dashboard",
    tags: ["Dashboard"],
    security: [{ [bearerAuth.name]: [] }],
    summary: "Role-aware overview",
    description:
        "Doctors and nurses get patient totals, a status breakdown, patients needing attention and recent readings. " +
        "Admins and hospital admins get staff counts by role and recently added staff.",
    responses: { 200: { description: "Overview for the caller's role" }, 401: errorResponses[401] },
});
