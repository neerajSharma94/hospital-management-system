import bcrypt from "bcryptjs";
import { toDTO } from "../../lib/to-json.js";
import { env } from "../../config/env.js";
import { HttpError } from "../../lib/http-error.js";
import { UserModel } from "../users/user.model.js";
import { hashPassword } from "../users/user.service.js";
import type { ChangePasswordInput, LoginInput } from "./auth.schemas.js";
import { signToken } from "./token.js";

// Compared against when the username does not exist, so a failed login takes
// the same time either way and does not reveal which usernames are registered.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-not-a-real-password", 12);

export async function login({ username, password }: LoginInput) {
    const user = await UserModel.findOne({ username }).select("+password");
    const passwordMatches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

    if (!user || !passwordMatches) throw HttpError.unauthorized("Invalid username or password");
    if (!user.isActive) throw HttpError.forbidden("This account has been deactivated");

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken({ sub: String(user._id), role: user.role });
    return { token, expiresIn: env.JWT_EXPIRES_IN, user: toDTO(user) };
}

export async function getCurrentUser(id: string) {
    const user = await UserModel.findById(id);
    if (!user) throw HttpError.notFound("User not found");
    return toDTO(user);
}

export async function changePassword(userId: string, { currentPassword, newPassword }: ChangePasswordInput) {
    const user = await UserModel.findById(userId).select("+password");
    if (!user) throw HttpError.notFound("User not found");
    if (!(await bcrypt.compare(currentPassword, user.password))) {
        throw HttpError.badRequest("Current password is incorrect", [
            { path: "currentPassword", message: "Current password is incorrect" },
        ]);
    }
    user.password = await hashPassword(newPassword);
    await user.save();
}
