import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, TextField } from "@mui/material";
import dayjs from "dayjs";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { getErrorMessage, getFieldErrors } from "../../api/client";
import { BLOOD_GROUPS, type Patient } from "../../api/types";
import { useSavePatient } from "./queries";

const optionalNumber = (min: number, max: number, label: string) =>
    z
        .union([
            z.literal(""),
            z.coerce.number().min(min, `${label} must be at least ${min}`).max(max, `${label} must be at most ${max}`),
        ])
        .transform((value) => (value === "" ? undefined : value));

const patientSchema = z.object({
    fullName: z.string().trim().min(2, "Enter the patient's full name").max(100),
    dateOfBirth: z
        .string()
        .min(1, "Enter the date of birth")
        .refine((value) => !dayjs(value).isAfter(dayjs()), "Date of birth cannot be in the future"),
    gender: z.enum(["male", "female", "other"], { message: "Select a gender" }),
    bloodGroup: z.union([z.literal(""), z.enum(BLOOD_GROUPS)]).transform((value) => value || undefined),
    phone: z
        .string()
        .trim()
        .refine((value) => value === "" || /^\+?[\d\s-]{7,20}$/.test(value), "Enter a valid phone number")
        .transform((value) => value || undefined),
    heightCm: optionalNumber(30, 272, "Height"),
    weightKg: optionalNumber(1, 500, "Weight"),
    notes: z
        .string()
        .trim()
        .max(1000)
        .transform((value) => value || undefined),
});
type PatientFormInput = z.input<typeof patientSchema>;
type PatientFormOutput = z.output<typeof patientSchema>;

const emptyForm: PatientFormInput = {
    fullName: "",
    dateOfBirth: "",
    gender: "" as never,
    bloodGroup: "",
    phone: "",
    heightCm: "",
    weightKg: "",
    notes: "",
};

function toFormValues(patient: Patient): PatientFormInput {
    return {
        fullName: patient.fullName,
        dateOfBirth: dayjs(patient.dateOfBirth).format("YYYY-MM-DD"),
        gender: patient.gender,
        bloodGroup: patient.bloodGroup ?? "",
        phone: patient.phone ?? "",
        heightCm: patient.heightCm ?? "",
        weightKg: patient.weightKg ?? "",
        notes: patient.notes ?? "",
    };
}

interface PatientFormDialogProps {
    open: boolean;
    onClose: () => void;
    /** When given, the dialog edits this patient instead of registering a new one. */
    patient?: Patient;
}

export function PatientFormDialog({ open, onClose, patient }: PatientFormDialogProps) {
    const { enqueueSnackbar } = useSnackbar();
    const navigate = useNavigate();
    const savePatient = useSavePatient();
    const isEdit = Boolean(patient);

    const {
        register,
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<PatientFormInput, unknown, PatientFormOutput>({
        resolver: zodResolver(patientSchema),
        defaultValues: emptyForm,
    });

    useEffect(() => {
        if (open) reset(patient ? toFormValues(patient) : emptyForm);
    }, [open, patient, reset]);

    const onSubmit = handleSubmit(async (values) => {
        try {
            const saved = await savePatient.mutateAsync({ id: patient?.id, body: values });
            enqueueSnackbar(isEdit ? "Patient details updated" : `${saved.fullName} registered as ${saved.mrn}`, {
                variant: "success",
            });
            onClose();
            if (!isEdit) navigate(`/patients/${saved.id}`);
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            Object.entries(fieldErrors).forEach(([field, message]) =>
                setError(field as keyof PatientFormInput, { message }),
            );
            if (!Object.keys(fieldErrors).length) enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    });

    const field = (name: keyof PatientFormInput) => ({
        ...register(name),
        error: Boolean(errors[name]),
        helperText: errors[name]?.message,
        fullWidth: true,
    });

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <form onSubmit={onSubmit} noValidate>
                <DialogTitle>{isEdit ? `Edit ${patient?.fullName}` : "Register patient"}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ pt: 1 }}>
                        <Grid size={12}>
                            <TextField label="Full name" autoFocus {...field("fullName")} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                label="Date of birth"
                                type="date"
                                {...field("dateOfBirth")}
                                slotProps={{
                                    inputLabel: { shrink: true },
                                    htmlInput: { max: dayjs().format("YYYY-MM-DD") },
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="gender"
                                control={control}
                                render={({ field: { value, onChange, onBlur, name, ref } }) => (
                                    <TextField
                                        select
                                        label="Gender"
                                        fullWidth
                                        {...{ value: value ?? "", onChange, onBlur, name, inputRef: ref }}
                                        error={Boolean(errors.gender)}
                                        helperText={errors.gender?.message}
                                    >
                                        <MenuItem value="female">Female</MenuItem>
                                        <MenuItem value="male">Male</MenuItem>
                                        <MenuItem value="other">Other</MenuItem>
                                    </TextField>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="bloodGroup"
                                control={control}
                                render={({ field: { value, onChange, onBlur, name, ref } }) => (
                                    <TextField
                                        select
                                        label="Blood group"
                                        fullWidth
                                        {...{ value: value ?? "", onChange, onBlur, name, inputRef: ref }}
                                    >
                                        <MenuItem value="">Unknown</MenuItem>
                                        {BLOOD_GROUPS.map((group) => (
                                            <MenuItem key={group} value={group}>
                                                {group}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField label="Phone" type="tel" {...field("phone")} />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <TextField label="Height (cm)" type="number" {...field("heightCm")} />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <TextField
                                label="Weight (kg)"
                                type="number"
                                {...field("weightKg")}
                                slotProps={{ htmlInput: { step: 0.1 } }}
                            />
                        </Grid>
                        <Grid size={12}>
                            <TextField
                                label="Notes (allergies, conditions…)"
                                multiline
                                minRows={2}
                                {...field("notes")}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="contained" loading={isSubmitting}>
                        {isEdit ? "Save changes" : "Register patient"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
