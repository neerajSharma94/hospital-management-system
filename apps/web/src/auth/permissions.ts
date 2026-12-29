import { CLINICAL_ROLES, MANAGER_ROLES, type Role } from "@hms/shared";

export const STAFF_MANAGERS: Role[] = [...MANAGER_ROLES];
export const CLINICIANS: Role[] = [...CLINICAL_ROLES];
export const EVERYONE: Role[] = [...STAFF_MANAGERS, ...CLINICIANS];

/** Landing page after login. */
export function homePathFor(_role: Role): string {
    return "/dashboard";
}
