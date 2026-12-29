import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router";

export default function NotFoundPage() {
    return (
        <Box sx={{ textAlign: "center", py: 10, px: 2 }}>
            <Typography variant="h3" component="p" color="text.secondary" sx={{ fontWeight: 700 }}>
                404
            </Typography>
            <Typography variant="h5" component="h1" sx={{ mt: 1 }}>
                Page not found
            </Typography>
            <Button component={Link} to="/" variant="contained" sx={{ mt: 3 }}>
                Back to home
            </Button>
        </Box>
    );
}
