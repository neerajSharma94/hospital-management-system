export const ROLES = ["admin", "hospital_admin", "doctor", "nurse"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
    admin: "Administrator",
    hospital_admin: "Hospital Admin",
    doctor: "Doctor",
    nurse: "Nurse",
};

/** Roles that manage staff accounts. */
export const MANAGER_ROLES = ["admin", "hospital_admin"] as const satisfies readonly Role[];
/** Roles that work with patients and their vitals. */
export const CLINICAL_ROLES = ["doctor", "nurse"] as const satisfies readonly Role[];

/** Which roles each role is allowed to create and manage. */
export const MANAGEABLE_ROLES: Record<Role, readonly Role[]> = {
    admin: ["hospital_admin", "doctor", "nurse"],
    hospital_admin: ["doctor", "nurse"],
    doctor: [],
    nurse: [],
};

export function canManage(actor: Role, target: Role): boolean {
    return MANAGEABLE_ROLES[actor].includes(target);
}

export function isClinician(role: Role): boolean {
    return (CLINICAL_ROLES as readonly Role[]).includes(role);
}
