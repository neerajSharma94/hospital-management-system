import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { getErrorMessage, getFieldErrors } from "../../api/client";
import { authApi } from "../../api/endpoints";
import { PASSWORD_HINT, passwordSchema } from "../../lib/password";

const schema = z
    .object({
        currentPassword: z.string().min(1, "Enter your current password"),
        newPassword: passwordSchema,
        confirmPassword: z.string(),
    })
    .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] })
    .refine((v) => v.newPassword !== v.currentPassword, {
        message: "Choose a password different from your current one",
        path: ["newPassword"],
    });
type Form = z.infer<typeof schema>;

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { enqueueSnackbar } = useSnackbar();
    const mutation = useMutation({ mutationFn: authApi.changePassword });
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<Form>({ resolver: zodResolver(schema) });

    useEffect(() => {
        if (open) reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
    }, [open, reset]);

    const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
        try {
            await mutation.mutateAsync({ currentPassword, newPassword });
            enqueueSnackbar("Password changed", { variant: "success" });
            onClose();
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            Object.entries(fieldErrors).forEach(([field, message]) => setError(field as keyof Form, { message }));
            if (!Object.keys(fieldErrors).length) enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    });

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <form onSubmit={onSubmit} noValidate>
                <DialogTitle>Change password</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label="Current password"
                            type="password"
                            autoComplete="current-password"
                            autoFocus
                            {...register("currentPassword")}
                            error={Boolean(errors.currentPassword)}
                            helperText={errors.currentPassword?.message}
                        />
                        <TextField
                            label="New password"
                            type="password"
                            autoComplete="new-password"
                            {...register("newPassword")}
                            error={Boolean(errors.newPassword)}
                            helperText={errors.newPassword?.message ?? PASSWORD_HINT}
                        />
                        <TextField
                            label="Confirm new password"
                            type="password"
                            autoComplete="new-password"
                            {...register("confirmPassword")}
                            error={Boolean(errors.confirmPassword)}
                            helperText={errors.confirmPassword?.message}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="contained" loading={isSubmitting}>
                        Change password
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
