import { Box, CircularProgress } from "@mui/material";

export function FullPageLoader() {
    return (
        <Box sx={{ display: "grid", placeItems: "center", minHeight: "60vh" }} role="status" aria-label="Loading">
            <CircularProgress />
        </Box>
    );
}
