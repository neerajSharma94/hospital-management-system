import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import MonitorHeartOutlinedIcon from "@mui/icons-material/MonitorHeartOutlined";
import {
    Box,
    Button,
    Card,
    CardContent,
    Grid,
    MenuItem,
    Skeleton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../../api/client";
import type { Measurement, Patient } from "../../api/types";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { VitalStatusChip } from "../../components/VitalStatusChip";
import { downloadCsv } from "../../lib/csv";
import { ageFromDob, capitalize, formatDate, formatDateTime, formatRelative } from "../../lib/format";
import {
    assessBloodPressure,
    assessHeartRate,
    assessSpo2,
    assessTemperature,
    bmi,
    type VitalAssessment,
} from "@hms/shared";
import { PatientFormDialog } from "./PatientFormDialog";
import { RecordVitalsDialog } from "./RecordVitalsDialog";
import { useMeasurements, usePatient } from "./queries";
import { VitalsChart } from "./VitalsChart";

const RANGES = {
    "24h": { label: "Last 24 hours", from: () => dayjs().subtract(24, "hour") },
    "7d": { label: "Last 7 days", from: () => dayjs().subtract(7, "day") },
    "30d": { label: "Last 30 days", from: () => dayjs().subtract(30, "day") },
    all: { label: "All time", from: () => null },
} as const;
type RangeKey = keyof typeof RANGES;

function VitalTile({
    label,
    value,
    unit,
    assessment,
}: {
    label: string;
    value?: string;
    unit: string;
    assessment?: VitalAssessment;
}) {
    return (
        <Card sx={{ height: "100%" }}>
            <CardContent>
                <Typography variant="body2" color="text.secondary">
                    {label}
                </Typography>
                <Typography variant="h4" component="p" sx={{ my: 0.5 }}>
                    {value ?? "—"}
                    {value && (
                        <Typography component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                            {unit}
                        </Typography>
                    )}
                </Typography>
                {assessment && <VitalStatusChip status={assessment.status} label={assessment.label} />}
            </CardContent>
        </Card>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <Stack direction="row" sx={{ justifyContent: "space-between", py: 1, borderBottom: 1, borderColor: "divider" }}>
            <Typography color="text.secondary">{label}</Typography>
            <Typography sx={{ fontWeight: 500, textAlign: "right" }}>{value}</Typography>
        </Stack>
    );
}

function PatientInfoCard({ patient }: { patient: Patient }) {
    const bodyMassIndex = bmi(patient.heightCm, patient.weightKg);
    return (
        <Card sx={{ height: "100%" }}>
            <CardContent>
                <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
                    Details
                </Typography>
                <InfoRow label="Date of birth" value={formatDate(patient.dateOfBirth)} />
                <InfoRow label="Blood group" value={patient.bloodGroup ?? "Unknown"} />
                <InfoRow label="Height" value={patient.heightCm ? `${patient.heightCm} cm` : "—"} />
                <InfoRow label="Weight" value={patient.weightKg ? `${patient.weightKg} kg` : "—"} />
                <InfoRow label="BMI" value={bodyMassIndex ? String(bodyMassIndex) : "—"} />
                <InfoRow label="Phone" value={patient.phone ?? "—"} />
                <InfoRow label="Registered" value={formatDate(patient.createdAt)} />
                {patient.notes && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                            Notes
                        </Typography>
                        <Typography sx={{ whiteSpace: "pre-wrap" }}>{patient.notes}</Typography>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}

function MeasurementTable({ measurements }: { measurements: Measurement[] }) {
    const rows = useMemo(() => [...measurements].reverse(), [measurements]);
    return (
        <TableContainer sx={{ maxHeight: 420 }}>
            <Table stickyHeader size="small" aria-label="Vitals history">
                <TableHead>
                    <TableRow>
                        <TableCell>Recorded</TableCell>
                        <TableCell align="right">Heart rate</TableCell>
                        <TableCell align="right">Blood pressure</TableCell>
                        <TableCell align="right">SpO₂</TableCell>
                        <TableCell align="right">Temp</TableCell>
                        <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Recorded by</TableCell>
                        <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Notes</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rows.map((m) => (
                        <TableRow key={m.id} hover>
                            <TableCell>{formatDateTime(m.recordedAt)}</TableCell>
                            <TableCell align="right">{m.heartRate} bpm</TableCell>
                            <TableCell align="right">
                                {m.systolic !== undefined ? `${m.systolic}/${m.diastolic}` : "—"}
                            </TableCell>
                            <TableCell align="right">{m.spo2 !== undefined ? `${m.spo2}%` : "—"}</TableCell>
                            <TableCell align="right">
                                {m.temperatureC !== undefined ? `${m.temperatureC.toFixed(1)}°C` : "—"}
                            </TableCell>
                            <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                {m.recordedBy?.fullName ?? "—"}
                            </TableCell>
                            <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, color: "text.secondary" }}>
                                {m.notes ?? ""}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
}

function exportMeasurements(patient: Patient, measurements: Measurement[]) {
    downloadCsv(
        `${patient.mrn}-vitals-${dayjs().format("YYYY-MM-DD")}.csv`,
        [
            "Recorded at",
            "Heart rate (bpm)",
            "Systolic (mmHg)",
            "Diastolic (mmHg)",
            "SpO2 (%)",
            "Temperature (C)",
            "Recorded by",
            "Notes",
        ],
        measurements.map((m) => [
            dayjs(m.recordedAt).format("YYYY-MM-DD HH:mm"),
            m.heartRate,
            m.systolic,
            m.diastolic,
            m.spo2,
            m.temperatureC,
            m.recordedBy?.fullName,
            m.notes,
        ]),
    );
}

export default function PatientDetailPage() {
    const { patientId = "" } = useParams();
    const [range, setRange] = useState<RangeKey>("7d");
    const [editOpen, setEditOpen] = useState(false);
    const [vitalsOpen, setVitalsOpen] = useState(false);
    // Computed once per range change so the query key stays stable between renders.
    const from = useMemo(() => RANGES[range].from()?.toISOString(), [range]);

    const patientQuery = usePatient(patientId);
    const measurementsQuery = useMeasurements(patientId, from);

    if (patientQuery.isPending) {
        return (
            <Stack spacing={2}>
                <Skeleton variant="text" width={300} height={48} />
                <Skeleton variant="rounded" height={140} />
                <Skeleton variant="rounded" height={360} />
            </Stack>
        );
    }
    if (patientQuery.isError) {
        return <ErrorState message={getErrorMessage(patientQuery.error)} onRetry={() => patientQuery.refetch()} />;
    }

    const patient = patientQuery.data;
    const vitals = patient.latestVitals;
    const measurements = measurementsQuery.data ?? [];

    return (
        <>
            <Button component={Link} to="/patients" startIcon={<ArrowBackIcon />} sx={{ mb: 1 }}>
                All patients
            </Button>
            <PageHeader
                title={patient.fullName}
                subtitle={`${patient.mrn} · ${ageFromDob(patient.dateOfBirth)} years · ${capitalize(patient.gender)}`}
                actions={
                    <>
                        <Button variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => setEditOpen(true)}>
                            Edit
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={<MonitorHeartOutlinedIcon />}
                            onClick={() => setVitalsOpen(true)}
                        >
                            Record vitals
                        </Button>
                    </>
                }
            />

            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {vitals?.recordedAt ? `Latest reading ${formatRelative(vitals.recordedAt)}` : "No vitals recorded yet"}
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 6, md: 3 }}>
                    <VitalTile
                        label="Heart rate"
                        unit="bpm"
                        value={vitals?.heartRate?.toString()}
                        assessment={vitals?.heartRate !== undefined ? assessHeartRate(vitals.heartRate) : undefined}
                    />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                    <VitalTile
                        label="Blood pressure"
                        unit="mmHg"
                        value={vitals?.systolic !== undefined ? `${vitals.systolic}/${vitals.diastolic}` : undefined}
                        assessment={
                            vitals?.systolic !== undefined && vitals.diastolic !== undefined
                                ? assessBloodPressure(vitals.systolic, vitals.diastolic)
                                : undefined
                        }
                    />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                    <VitalTile
                        label="SpO₂"
                        unit="%"
                        value={vitals?.spo2?.toString()}
                        assessment={vitals?.spo2 !== undefined ? assessSpo2(vitals.spo2) : undefined}
                    />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                    <VitalTile
                        label="Temperature"
                        unit="°C"
                        value={vitals?.temperatureC?.toFixed(1)}
                        assessment={
                            vitals?.temperatureC !== undefined ? assessTemperature(vitals.temperatureC) : undefined
                        }
                    />
                </Grid>
            </Grid>

            <Grid container spacing={2}>
                <Grid size={{ xs: 12, lg: 8 }}>
                    <Card>
                        <CardContent>
                            <Stack
                                direction="row"
                                sx={{
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    mb: 2,
                                    gap: 2,
                                    flexWrap: "wrap",
                                }}
                            >
                                <Typography variant="h6" component="h2">
                                    Vitals trend
                                </Typography>
                                <TextField
                                    select
                                    size="small"
                                    value={range}
                                    onChange={(event) => setRange(event.target.value as RangeKey)}
                                    aria-label="Time range"
                                >
                                    {(Object.keys(RANGES) as RangeKey[]).map((key) => (
                                        <MenuItem key={key} value={key}>
                                            {RANGES[key].label}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Stack>
                            {measurementsQuery.isError ? (
                                <ErrorState
                                    message={getErrorMessage(measurementsQuery.error)}
                                    onRetry={() => measurementsQuery.refetch()}
                                />
                            ) : measurementsQuery.isPending ? (
                                <Skeleton variant="rounded" height={320} />
                            ) : measurements.length === 0 ? (
                                <EmptyState
                                    title="No readings in this period"
                                    description="Record vitals or choose a longer time range."
                                />
                            ) : (
                                <VitalsChart measurements={measurements} />
                            )}
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, lg: 4 }}>
                    <PatientInfoCard patient={patient} />
                </Grid>
                {measurements.length > 0 && (
                    <Grid size={12}>
                        <Card>
                            <CardContent>
                                <Stack
                                    direction="row"
                                    sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}
                                >
                                    <Typography variant="h6" component="h2">
                                        History
                                    </Typography>
                                    <Button
                                        size="small"
                                        startIcon={<FileDownloadOutlinedIcon />}
                                        onClick={() => exportMeasurements(patient, measurements)}
                                    >
                                        Export CSV
                                    </Button>
                                </Stack>
                                <MeasurementTable measurements={measurements} />
                            </CardContent>
                        </Card>
                    </Grid>
                )}
            </Grid>

            <PatientFormDialog open={editOpen} onClose={() => setEditOpen(false)} patient={patient} />
            <RecordVitalsDialog
                open={vitalsOpen}
                onClose={() => setVitalsOpen(false)}
                patientId={patient.id}
                patientName={patient.fullName}
            />
        </>
    );
}
