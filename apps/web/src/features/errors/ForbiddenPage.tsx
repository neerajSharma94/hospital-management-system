import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router";

export function ForbiddenPage() {
    return (
        <Box sx={{ textAlign: "center", py: 10 }}>
            <Typography variant="h3" component="p" color="text.secondary" sx={{ fontWeight: 700 }}>
                403
            </Typography>
            <Typography variant="h5" component="h1" sx={{ mt: 1 }}>
                You don't have access to this page
            </Typography>
            <Button component={Link} to="/" variant="contained" sx={{ mt: 3 }}>
                Go to my dashboard
            </Button>
        </Box>
    );
}
