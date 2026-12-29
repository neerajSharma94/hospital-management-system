import { ROLES, isClinician, type Role, type VitalStatus } from "@hms/shared";
import { toDTO } from "../../lib/to-json.js";
import type { AuthUser } from "../../types/express.js";
import { MeasurementModel } from "../measurements/measurement.model.js";
import { PatientModel } from "../patients/patient.model.js";
import { MANAGEABLE_ROLES } from "../users/roles.js";
import { UserModel } from "../users/user.model.js";

const DAY_MS = 24 * 60 * 60 * 1000;

async function clinicalOverview() {
    const now = Date.now();
    const [totalPatients, newThisWeek, readingsToday, statusCounts, attention, recentReadings] = await Promise.all([
        PatientModel.countDocuments(),
        PatientModel.countDocuments({ createdAt: { $gte: new Date(now - 7 * DAY_MS) } }),
        MeasurementModel.countDocuments({ recordedAt: { $gte: new Date(now - DAY_MS) } }),
        PatientModel.aggregate<{ _id: VitalStatus | null; count: number }>([
            { $group: { _id: "$vitalStatus", count: { $sum: 1 } } },
        ]),
        // Critical first, then warning; most recent readings first within each.
        PatientModel.aggregate([
            { $match: { vitalStatus: { $in: ["critical", "warning"] } } },
            { $addFields: { severity: { $cond: [{ $eq: ["$vitalStatus", "critical"] }, 0, 1] } } },
            { $sort: { severity: 1, "latestVitals.recordedAt": -1 } },
            { $limit: 6 },
            { $project: { fullName: 1, mrn: 1, vitalStatus: 1, latestVitals: 1 } },
        ]),
        MeasurementModel.find()
            .sort({ recordedAt: -1 })
            .limit(8)
            .populate("patient", "fullName mrn")
            .populate("recordedBy", "fullName role"),
    ]);

    const byStatus = { critical: 0, warning: 0, normal: 0, none: 0 };
    for (const { _id, count } of statusCounts) byStatus[_id ?? "none"] += count;

    return {
        kind: "clinical" as const,
        totals: { patients: totalPatients, newThisWeek, readingsToday },
        byStatus,
        attention: attention.map(({ _id, ...rest }) => ({ id: String(_id), ...rest })),
        recentReadings: recentReadings.map((reading) => toDTO(reading)),
    };
}

async function staffOverview(actor: AuthUser) {
    const visibleRoles = MANAGEABLE_ROLES[actor.role];
    const [roleCounts, inactive, recentStaff, totalPatients] = await Promise.all([
        UserModel.aggregate<{ _id: Role; count: number }>([
            { $match: { role: { $in: visibleRoles } } },
            { $group: { _id: "$role", count: { $sum: 1 } } },
        ]),
        UserModel.countDocuments({ role: { $in: visibleRoles }, isActive: false }),
        UserModel.find({ role: { $in: visibleRoles } })
            .sort({ createdAt: -1 })
            .limit(5),
        PatientModel.countDocuments(),
    ]);

    const byRole = Object.fromEntries(
        ROLES.filter((role) => visibleRoles.includes(role)).map((role) => [
            role,
            roleCounts.find((row) => row._id === role)?.count ?? 0,
        ]),
    );
    const total = Object.values(byRole).reduce((sum, count) => sum + count, 0);

    return {
        kind: "staff" as const,
        totals: { staff: total, active: total - inactive, inactive, patients: totalPatients },
        byRole,
        recentStaff: recentStaff.map((user) => toDTO(user)),
    };
}

export function getDashboard(actor: AuthUser) {
    return isClinician(actor.role) ? clinicalOverview() : staffOverview(actor);
}
