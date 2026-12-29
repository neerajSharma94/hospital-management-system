import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/http-error.js";
import type { Role } from "../modules/users/roles.js";

/** Allows the request through only if the authenticated user has one of the given roles. */
export function authorize(...allowed: readonly Role[]) {
    return (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) throw HttpError.unauthorized();
        if (!allowed.includes(req.user.role)) throw HttpError.forbidden();
        next();
    };
}
