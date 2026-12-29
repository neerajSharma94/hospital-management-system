import { z } from "zod";
import { passwordSchema, userSchema } from "../users/user.schemas.js";

export const loginSchema = z
    .object({
        username: z.string().trim().toLowerCase().min(1, "Username is required"),
        password: z.string().min(1, "Password is required"),
    })
    .openapi("LoginInput");

export const loginResponseSchema = z
    .object({
        token: z.string(),
        expiresIn: z.string(),
        user: userSchema,
    })
    .openapi("LoginResponse");

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: passwordSchema,
    })
    .refine((value) => value.currentPassword !== value.newPassword, {
        message: "New password must be different from the current one",
        path: ["newPassword"],
    })
    .openapi("ChangePasswordInput");

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
