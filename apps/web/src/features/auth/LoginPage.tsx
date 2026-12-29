import { zodResolver } from "@hookform/resolvers/zod";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    IconButton,
    InputAdornment,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { homePathFor } from "../../auth/permissions";

const loginSchema = z.object({
    username: z.string().trim().min(1, "Enter your username"),
    password: z.string().min(1, "Enter your password"),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [showPassword, setShowPassword] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { username: "", password: "" } });

    if (user) return <Navigate to={homePathFor(user.role)} replace />;

    const onSubmit = handleSubmit(async ({ username, password }) => {
        setServerError(null);
        try {
            const loggedIn = await login(username, password);
            const from = (location.state as { from?: string } | null)?.from;
            navigate(from && from !== "/" ? from : homePathFor(loggedIn.role), { replace: true });
        } catch (error) {
            setServerError(getErrorMessage(error));
        }
    });

    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "grid",
                placeItems: "center",
                p: 2,
                background: (theme) =>
                    `radial-gradient(circle at 20% 20%, ${theme.vars?.palette.primary.main}22, transparent 40%), ${theme.vars?.palette.background.default}`,
            }}
        >
            <Card sx={{ width: "100%", maxWidth: 420 }}>
                <CardContent sx={{ p: 4 }}>
                    <Stack spacing={1} sx={{ alignItems: "center", mb: 3 }}>
                        <LocalHospitalIcon color="primary" sx={{ fontSize: 44 }} />
                        <Typography variant="h5" component="h1">
                            Hospital Management System
                        </Typography>
                        <Typography color="text.secondary">Sign in to continue</Typography>
                    </Stack>

                    <Stack component="form" spacing={2.5} onSubmit={onSubmit} noValidate>
                        {serverError && <Alert severity="error">{serverError}</Alert>}
                        <TextField
                            label="Username"
                            autoComplete="username"
                            autoFocus
                            {...register("username")}
                            error={Boolean(errors.username)}
                            helperText={errors.username?.message}
                        />
                        <TextField
                            label="Password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            {...register("password")}
                            error={Boolean(errors.password)}
                            helperText={errors.password?.message}
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                onClick={() => setShowPassword((value) => !value)}
                                                aria-label={showPassword ? "Hide password" : "Show password"}
                                                edge="end"
                                            >
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                        <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
                            Sign in
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
        </Box>
    );
}
