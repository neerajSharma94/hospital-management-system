import { zodResolver } from "@hookform/resolvers/zod";
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    InputAdornment,
    TextField,
} from "@mui/material";
import dayjs from "dayjs";
import { useSnackbar } from "notistack";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { getErrorMessage, getFieldErrors } from "../../api/client";
import { useRecordMeasurement } from "./queries";

const optionalInt = (min: number, max: number) =>
    z
        .union([
            z.literal(""),
            z.coerce.number().int("Whole numbers only").min(min, `Min ${min}`).max(max, `Max ${max}`),
        ])
        .transform((value) => (value === "" ? undefined : value));

const vitalsSchema = z
    .object({
        heartRate: z.coerce
            .number({ message: "Enter the heart rate" })
            .int("Whole numbers only")
            .min(20, "Min 20")
            .max(250, "Max 250"),
        systolic: optionalInt(50, 260),
        diastolic: optionalInt(30, 160),
        spo2: optionalInt(50, 100),
        temperatureC: z
            .union([z.literal(""), z.coerce.number().min(30, "Min 30").max(45, "Max 45")])
            .transform((value) => (value === "" ? undefined : value)),
        recordedAt: z
            .string()
            .min(1, "Enter the time")
            .refine((value) => !dayjs(value).isAfter(dayjs().add(1, "minute")), "Cannot be in the future"),
        notes: z
            .string()
            .trim()
            .max(500)
            .transform((value) => value || undefined),
    })
    .refine((v) => (v.systolic === undefined) === (v.diastolic === undefined), {
        message: "Enter both systolic and diastolic",
        path: ["diastolic"],
    })
    .refine((v) => v.systolic === undefined || v.diastolic === undefined || v.systolic > v.diastolic, {
        message: "Must be higher than diastolic",
        path: ["systolic"],
    });
type VitalsInput = z.input<typeof vitalsSchema>;
type VitalsOutput = z.output<typeof vitalsSchema>;

const nowLocal = () => dayjs().format("YYYY-MM-DDTHH:mm");

interface RecordVitalsDialogProps {
    open: boolean;
    onClose: () => void;
    patientId: string;
    patientName: string;
}

export function RecordVitalsDialog({ open, onClose, patientId, patientName }: RecordVitalsDialogProps) {
    const { enqueueSnackbar } = useSnackbar();
    const record = useRecordMeasurement(patientId);
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<VitalsInput, unknown, VitalsOutput>({ resolver: zodResolver(vitalsSchema) });

    useEffect(() => {
        if (open) {
            reset({
                heartRate: "",
                systolic: "",
                diastolic: "",
                spo2: "",
                temperatureC: "",
                notes: "",
                recordedAt: nowLocal(),
            });
        }
    }, [open, reset]);

    const onSubmit = handleSubmit(async ({ recordedAt, ...values }) => {
        try {
            await record.mutateAsync({ ...values, recordedAt: dayjs(recordedAt).toISOString() });
            enqueueSnackbar("Vitals recorded", { variant: "success" });
            onClose();
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            Object.entries(fieldErrors).forEach(([field, message]) =>
                setError(field as keyof VitalsInput, { message }),
            );
            if (!Object.keys(fieldErrors).length) enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    });

    const numberField = (name: keyof VitalsInput, label: string, unit: string, step = 1) => (
        <TextField
            label={label}
            type="number"
            fullWidth
            {...register(name)}
            error={Boolean(errors[name])}
            helperText={errors[name]?.message}
            slotProps={{
                htmlInput: { step, inputMode: step === 1 ? "numeric" : "decimal" },
                input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
            }}
        />
    );

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <form onSubmit={onSubmit} noValidate>
                <DialogTitle>Record vitals · {patientName}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ pt: 1 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>{numberField("heartRate", "Heart rate", "bpm")}</Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>{numberField("spo2", "SpO₂", "%")}</Grid>
                        <Grid size={{ xs: 6 }}>{numberField("systolic", "Systolic", "mmHg")}</Grid>
                        <Grid size={{ xs: 6 }}>{numberField("diastolic", "Diastolic", "mmHg")}</Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>{numberField("temperatureC", "Temperature", "°C", 0.1)}</Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                label="Recorded at"
                                type="datetime-local"
                                fullWidth
                                {...register("recordedAt")}
                                error={Boolean(errors.recordedAt)}
                                helperText={errors.recordedAt?.message}
                                slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: nowLocal() } }}
                            />
                        </Grid>
                        <Grid size={12}>
                            <TextField label="Notes" multiline minRows={2} fullWidth {...register("notes")} />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="contained" loading={isSubmitting}>
                        Save vitals
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
