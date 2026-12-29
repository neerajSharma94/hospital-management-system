import { Box, Button, Typography } from "@mui/material";
import { useRouteError } from "react-router";

export default function RouteErrorPage() {
    const error = useRouteError();
    console.error(error);
    return (
        <Box sx={{ textAlign: "center", py: 10, px: 2 }}>
            <Typography variant="h5" component="h1">
                Something went wrong
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
                An unexpected error occurred. Reload the page to try again.
            </Typography>
            <Button onClick={() => window.location.reload()} variant="contained" sx={{ mt: 3 }}>
                Reload
            </Button>
        </Box>
    );
}
