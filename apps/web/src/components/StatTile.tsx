import { Card, CardContent, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface StatTileProps {
    label: string;
    value: number | string;
    icon: ReactNode;
    hint?: string;
}

export function StatTile({ label, value, icon, hint }: StatTileProps) {
    return (
        <Card sx={{ height: "100%" }}>
            <CardContent>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Typography variant="body2" color="text.secondary">
                        {label}
                    </Typography>
                    <Stack sx={{ color: "primary.main", "& svg": { fontSize: 22 } }} aria-hidden>
                        {icon}
                    </Stack>
                </Stack>
                <Typography variant="h4" component="p" sx={{ mt: 1 }}>
                    {value}
                </Typography>
                {hint && (
                    <Typography variant="caption" color="text.secondary">
                        {hint}
                    </Typography>
                )}
            </CardContent>
        </Card>
    );
}
