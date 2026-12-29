import { z } from "zod";
import { paginationQuerySchema } from "../../lib/pagination.js";
import { ROLES } from "./roles.js";

export const roleSchema = z.enum(ROLES).openapi("Role");

export const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number");

export const userSchema = z
    .object({
        id: z.string(),
        username: z.string(),
        fullName: z.string(),
        role: roleSchema,
        isActive: z.boolean(),
        lastLoginAt: z.iso.datetime().optional(),
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime(),
    })
    .openapi("User");

export const createUserSchema = z
    .object({
        username: z
            .string()
            .trim()
            .toLowerCase()
            .min(3)
            .max(32)
            .regex(/^[a-z0-9._-]+$/, "Only letters, numbers, dots, dashes and underscores"),
        fullName: z.string().trim().min(2).max(80),
        password: passwordSchema,
        role: roleSchema,
    })
    .openapi("CreateUserInput");

export const updateUserSchema = z
    .object({
        fullName: z.string().trim().min(2).max(80).optional(),
        isActive: z.boolean().optional(),
        password: passwordSchema.optional().openapi({ description: "Reset the user's password" }),
    })
    .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update")
    .openapi("UpdateUserInput");

export const listUsersQuerySchema = paginationQuerySchema.extend({
    role: roleSchema.optional(),
    search: z.string().trim().max(64).optional(),
});

export const idParamsSchema = z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
