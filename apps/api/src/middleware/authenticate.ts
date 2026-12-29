import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/http-error.js";
import { verifyToken } from "../modules/auth/token.js";
import { UserModel } from "../modules/users/user.model.js";

/**
 * Verifies the bearer token and loads the user, so deactivated or deleted
 * accounts lose access immediately instead of when their token expires.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    if (!token) throw HttpError.unauthorized();

    const payload = verifyToken(token);
    const user = await UserModel.findById(payload.sub).lean();
    if (!user || !user.isActive) throw HttpError.unauthorized("Account is inactive or no longer exists");

    req.user = { id: String(user._id), username: user.username, fullName: user.fullName, role: user.role };
    next();
}
