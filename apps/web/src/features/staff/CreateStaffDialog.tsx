import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from "@mui/material";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { getErrorMessage, getFieldErrors } from "../../api/client";
import { MANAGEABLE_ROLES, ROLE_LABELS, ROLES, type Role } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { PASSWORD_HINT, passwordSchema } from "../../lib/password";
import { useCreateStaff } from "./queries";

const staffSchema = z.object({
    fullName: z.string().trim().min(2, "Enter the full name").max(80),
    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "At least 3 characters")
        .max(32)
        .regex(/^[a-z0-9._-]+$/, "Only letters, numbers, dots, dashes and underscores"),
    password: passwordSchema,
    role: z.enum(ROLES),
});
type StaffForm = z.infer<typeof staffSchema>;

interface CreateStaffDialogProps {
    open: boolean;
    onClose: () => void;
}

export function CreateStaffDialog({ open, onClose }: CreateStaffDialogProps) {
    const { user } = useAuth();
    const { enqueueSnackbar } = useSnackbar();
    const createStaff = useCreateStaff();
    const allowedRoles: readonly Role[] = user ? MANAGEABLE_ROLES[user.role] : [];

    const {
        register,
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<StaffForm>({
        resolver: zodResolver(staffSchema),
        defaultValues: { fullName: "", username: "", password: "", role: allowedRoles.at(-1) ?? "nurse" },
    });

    useEffect(() => {
        if (open) reset();
    }, [open, reset]);

    const onSubmit = handleSubmit(async (values) => {
        try {
            const created = await createStaff.mutateAsync(values);
            enqueueSnackbar(`${created.fullName} was added as ${ROLE_LABELS[created.role]}`, { variant: "success" });
            onClose();
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            Object.entries(fieldErrors).forEach(([field, message]) => setError(field as keyof StaffForm, { message }));
            if (getErrorMessage(error).includes("username"))
                setError("username", { message: "This username is taken" });
            else if (!Object.keys(fieldErrors).length) enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    });

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <form onSubmit={onSubmit} noValidate>
                <DialogTitle>Add staff member</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label="Full name"
                            {...register("fullName")}
                            error={Boolean(errors.fullName)}
                            helperText={errors.fullName?.message}
                            autoFocus
                        />
                        <TextField
                            label="Username"
                            {...register("username")}
                            error={Boolean(errors.username)}
                            helperText={errors.username?.message ?? "Used to sign in"}
                            autoComplete="off"
                        />
                        <TextField
                            label="Temporary password"
                            type="password"
                            {...register("password")}
                            error={Boolean(errors.password)}
                            helperText={errors.password?.message ?? PASSWORD_HINT}
                            autoComplete="new-password"
                        />
                        <Controller
                            name="role"
                            control={control}
                            render={({ field }) => (
                                <TextField
                                    select
                                    label="Role"
                                    {...field}
                                    error={Boolean(errors.role)}
                                    helperText={errors.role?.message}
                                >
                                    {allowedRoles.map((role) => (
                                        <MenuItem key={role} value={role}>
                                            {ROLE_LABELS[role]}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="contained" loading={isSubmitting}>
                        Add staff
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
