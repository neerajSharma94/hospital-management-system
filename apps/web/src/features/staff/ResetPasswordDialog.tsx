import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { getErrorMessage } from "../../api/client";
import { usersApi } from "../../api/endpoints";
import type { User } from "../../api/types";
import { PASSWORD_HINT, passwordSchema } from "../../lib/password";

const schema = z.object({ password: passwordSchema });
type Form = z.infer<typeof schema>;

export function ResetPasswordDialog({ staff, onClose }: { staff: User | null; onClose: () => void }) {
    const { enqueueSnackbar } = useSnackbar();
    const mutation = useMutation({ mutationFn: (password: string) => usersApi.update(staff!.id, { password }) });
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<Form>({ resolver: zodResolver(schema) });

    useEffect(() => {
        if (staff) reset({ password: "" });
    }, [staff, reset]);

    const onSubmit = handleSubmit(async ({ password }) => {
        try {
            await mutation.mutateAsync(password);
            enqueueSnackbar(`Password reset for ${staff?.fullName}. Share it with them securely.`, {
                variant: "success",
            });
            onClose();
        } catch (error) {
            enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    });

    return (
        <Dialog open={Boolean(staff)} onClose={onClose} fullWidth maxWidth="xs">
            <form onSubmit={onSubmit} noValidate>
                <DialogTitle>Reset password</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ mb: 2 }}>
                        Set a temporary password for {staff?.fullName}. They can change it after signing in.
                    </DialogContentText>
                    <TextField
                        label="Temporary password"
                        type="password"
                        autoComplete="new-password"
                        fullWidth
                        autoFocus
                        {...register("password")}
                        error={Boolean(errors.password)}
                        helperText={errors.password?.message ?? PASSWORD_HINT}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="contained" loading={isSubmitting}>
                        Reset password
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
