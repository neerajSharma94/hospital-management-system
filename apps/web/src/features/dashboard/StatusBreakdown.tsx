import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlineOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmberOutlined";
import { Box, ButtonBase, Stack, Tooltip, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ClinicalDashboard } from "../../api/types";

type Key = keyof ClinicalDashboard["byStatus"];

const SEGMENTS: { key: Key; label: string; color: string; icon: ReactNode }[] = [
    { key: "critical", label: "Critical", color: "error.main", icon: <ErrorOutlineIcon fontSize="small" /> },
    { key: "warning", label: "Needs attention", color: "warning.main", icon: <WarningAmberIcon fontSize="small" /> },
    { key: "normal", label: "Stable", color: "success.main", icon: <CheckCircleOutlineIcon fontSize="small" /> },
    { key: "none", label: "No readings", color: "action.disabled", icon: <HelpOutlineIcon fontSize="small" /> },
];

/** A single segmented bar (one whole split into parts) with an icon + label + count legend. */
export function StatusBreakdown({ byStatus }: { byStatus: ClinicalDashboard["byStatus"] }) {
    const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
    const visible = SEGMENTS.filter((segment) => byStatus[segment.key] > 0);

    return (
        <Box>
            <Stack
                direction="row"
                sx={{ height: 14, gap: "2px", borderRadius: 1, overflow: "hidden", bgcolor: "action.hover" }}
                role="img"
                aria-label={SEGMENTS.map((s) => `${s.label}: ${byStatus[s.key]}`).join(", ")}
            >
                {visible.map((segment) => {
                    const count = byStatus[segment.key];
                    const percent = Math.round((count / total) * 100);
                    return (
                        <Tooltip key={segment.key} title={`${segment.label}: ${count} (${percent}%)`} arrow>
                            <Box sx={{ flexGrow: count, bgcolor: segment.color, minWidth: 6 }} />
                        </Tooltip>
                    );
                })}
            </Stack>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: 1, mt: 2 }}>
                {SEGMENTS.map((segment) => (
                    <ButtonBase
                        key={segment.key}
                        component={Link}
                        to={`/patients?status=${segment.key}`}
                        sx={{
                            justifyContent: "flex-start",
                            p: 1,
                            borderRadius: 2,
                            "&:hover": { bgcolor: "action.hover" },
                        }}
                    >
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                            <Box sx={{ color: segment.color, display: "flex" }}>{segment.icon}</Box>
                            <Box sx={{ textAlign: "left" }}>
                                <Typography variant="h6" component="p" sx={{ lineHeight: 1.2 }}>
                                    {byStatus[segment.key]}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {segment.label}
                                </Typography>
                            </Box>
                        </Stack>
                    </ButtonBase>
                ))}
            </Box>
        </Box>
    );
}
