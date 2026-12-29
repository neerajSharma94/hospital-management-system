import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { bearerAuth, errorResponses, registry } from "../../lib/openapi.js";
import { paginatedResponseSchema } from "../../lib/pagination.js";
import { MANAGER_ROLES } from "./roles.js";
import {
    createUserSchema,
    idParamsSchema,
    listUsersQuerySchema,
    updateUserSchema,
    userSchema,
} from "./user.schemas.js";
import { createUser, listUsers, updateUser } from "./user.service.js";

export const userRouter = Router();

userRouter.use(authenticate, authorize(...MANAGER_ROLES));

userRouter.get("/", async (req, res) => {
    res.json(await listUsers(req.user!, listUsersQuerySchema.parse(req.query)));
});

userRouter.post("/", async (req, res) => {
    res.status(201).json(await createUser(req.user!, createUserSchema.parse(req.body)));
});

userRouter.patch("/:id", async (req, res) => {
    const { id } = idParamsSchema.parse(req.params);
    res.json(await updateUser(req.user!, id, updateUserSchema.parse(req.body)));
});

const security = [{ [bearerAuth.name]: [] }];
const tags = ["Users"];

registry.registerPath({
    method: "get",
    path: "/users",
    tags,
    security,
    summary: "List staff accounts the caller can manage",
    description: "Admins see hospital admins, doctors and nurses. Hospital admins see doctors and nurses.",
    request: { query: listUsersQuerySchema },
    responses: {
        200: {
            description: "Paginated users",
            content: { "application/json": { schema: paginatedResponseSchema(userSchema) } },
        },
        401: errorResponses[401],
        403: errorResponses[403],
    },
});

registry.registerPath({
    method: "post",
    path: "/users",
    tags,
    security,
    summary: "Create a staff account",
    description:
        "Admins can create hospital admins, doctors and nurses. Hospital admins can create doctors and nurses.",
    request: { body: { content: { "application/json": { schema: createUserSchema } } } },
    responses: {
        201: { description: "Created", content: { "application/json": { schema: userSchema } } },
        400: errorResponses[400],
        403: errorResponses[403],
        409: { description: "Username taken", content: { "application/json": { schema: z.object({}) } } },
    },
});

registry.registerPath({
    method: "patch",
    path: "/users/{id}",
    tags,
    security,
    summary: "Update a staff account (rename, activate or deactivate, reset password)",
    request: { params: idParamsSchema, body: { content: { "application/json": { schema: updateUserSchema } } } },
    responses: {
        200: { description: "Updated", content: { "application/json": { schema: userSchema } } },
        400: errorResponses[400],
        403: errorResponses[403],
        404: errorResponses[404],
    },
});
