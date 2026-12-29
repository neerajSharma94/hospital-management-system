import bcrypt from "bcryptjs";
import { toDTO } from "../../lib/to-json.js";
import type { QueryFilter } from "mongoose";
import { HttpError } from "../../lib/http-error.js";
import { escapeRegex, paginate } from "../../lib/pagination.js";
import type { AuthUser } from "../../types/express.js";
import { MANAGEABLE_ROLES, canManage, type Role } from "./roles.js";
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from "./user.schemas.js";
import { UserModel, type User } from "./user.model.js";

const BCRYPT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function createUser(actor: AuthUser, input: CreateUserInput) {
    if (!canManage(actor.role, input.role)) {
        throw HttpError.forbidden(`A ${actor.role} cannot create a ${input.role} account`);
    }
    const user = await UserModel.create({ ...input, password: await hashPassword(input.password) });
    return toDTO(user);
}

export async function listUsers(actor: AuthUser, query: ListUsersQuery) {
    const visibleRoles = MANAGEABLE_ROLES[actor.role];
    if (query.role && !visibleRoles.includes(query.role)) {
        throw HttpError.forbidden(`A ${actor.role} cannot list ${query.role} accounts`);
    }

    const filter: QueryFilter<User> = { role: query.role ?? { $in: visibleRoles } };
    if (query.search) {
        const pattern = new RegExp(escapeRegex(query.search), "i");
        filter.$or = [{ username: pattern }, { fullName: pattern }];
    }

    const [users, total] = await Promise.all([
        UserModel.find(filter)
            .sort({ createdAt: -1 })
            .skip((query.page - 1) * query.limit)
            .limit(query.limit),
        UserModel.countDocuments(filter),
    ]);
    return paginate(
        users.map((d) => toDTO(d)),
        total,
        query,
    );
}

export async function updateUser(actor: AuthUser, id: string, input: UpdateUserInput) {
    if (id === actor.id && input.isActive === false) {
        throw HttpError.badRequest("You cannot deactivate your own account");
    }
    const user = await UserModel.findById(id);
    if (!user) throw HttpError.notFound("User not found");
    if (!canManage(actor.role, user.role as Role)) throw HttpError.forbidden();

    const { password, ...rest } = input;
    Object.assign(user, rest);
    if (password) user.password = await hashPassword(password);
    await user.save();
    return toDTO(user);
}
