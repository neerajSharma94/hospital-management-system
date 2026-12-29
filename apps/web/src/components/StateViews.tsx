import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import { Box, Button, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface StateViewProps {
    title: string;
    description?: string;
    action?: ReactNode;
}

function StateView({ icon, title, description, action }: StateViewProps & { icon: ReactNode }) {
    return (
        <Box sx={{ textAlign: "center", py: 8, px: 2, color: "text.secondary" }}>
            <Box sx={{ fontSize: 48, lineHeight: 1, mb: 1, "& svg": { fontSize: "inherit" } }}>{icon}</Box>
            <Typography variant="h6" color="text.primary">
                {title}
            </Typography>
            {description && <Typography sx={{ mt: 0.5 }}>{description}</Typography>}
            {action && <Box sx={{ mt: 2 }}>{action}</Box>}
        </Box>
    );
}

export function EmptyState(props: StateViewProps) {
    return <StateView icon={<InboxOutlinedIcon />} {...props} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <StateView
            icon={<ErrorOutlineIcon color="error" />}
            title="Couldn't load this data"
            description={message}
            action={onRetry && <Button onClick={onRetry}>Try again</Button>}
        />
    );
}
