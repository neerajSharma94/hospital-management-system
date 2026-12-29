import type { Role } from "../modules/users/roles.js";

export interface AuthUser {
    id: string;
    username: string;
    fullName: string;
    role: Role;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}
