import { z } from "zod";

/** Mirrors the API's password policy so users get feedback before submitting. */
export const passwordSchema = z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Za-z]/, "Must contain a letter")
    .regex(/\d/, "Must contain a number");

export const PASSWORD_HINT = "At least 8 characters with a letter and a number";
