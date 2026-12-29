import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmberOutlined";
import { Chip } from "@mui/material";
import type { VitalStatus } from "@hms/shared";

const CONFIG = {
    normal: { color: "success", icon: <CheckCircleOutlineIcon />, label: "Stable" },
    warning: { color: "warning", icon: <WarningAmberIcon />, label: "Needs attention" },
    critical: { color: "error", icon: <ErrorOutlineIcon />, label: "Critical" },
} as const;

/** Status is always shown with an icon and a text label, never color alone. */
export function VitalStatusChip({ status, label }: { status: VitalStatus; label?: string }) {
    const config = CONFIG[status];
    return (
        <Chip size="small" variant="outlined" color={config.color} icon={config.icon} label={label ?? config.label} />
    );
}
