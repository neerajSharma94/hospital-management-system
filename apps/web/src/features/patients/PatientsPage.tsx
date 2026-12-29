import AddIcon from "@mui/icons-material/Add";
import {
    Box,
    Button,
    Card,
    MenuItem,
    Skeleton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { getErrorMessage } from "../../api/client";
import type { ListPatientsParams } from "../../api/endpoints";
import type { Patient } from "../../api/types";
import { PageHeader } from "../../components/PageHeader";
import { SearchField } from "../../components/SearchField";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { VitalStatusChip } from "../../components/VitalStatusChip";
import { ageFromDob, capitalize, formatRelative } from "../../lib/format";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import { PatientFormDialog } from "./PatientFormDialog";
import { usePatientList } from "./queries";

type Sort = NonNullable<ListPatientsParams["sort"]>;
type StatusFilter = NonNullable<ListPatientsParams["status"]>;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
    { value: "critical", label: "Critical" },
    { value: "warning", label: "Needs attention" },
    { value: "normal", label: "Stable" },
    { value: "none", label: "No readings" },
];

function LatestVitals({ patient }: { patient: Patient }) {
    const vitals = patient.latestVitals;
    if (!vitals?.recordedAt)
        return (
            <Typography variant="body2" color="text.secondary">
                No readings yet
            </Typography>
        );
    const parts = [
        vitals.heartRate !== undefined && `${vitals.heartRate} bpm`,
        vitals.systolic !== undefined && `${vitals.systolic}/${vitals.diastolic}`,
        vitals.spo2 !== undefined && `SpO₂ ${vitals.spo2}%`,
    ].filter(Boolean);
    return (
        <Box>
            <Typography variant="body2">{parts.join(" · ")}</Typography>
            <Typography variant="caption" color="text.secondary">
                {formatRelative(vitals.recordedAt)}
            </Typography>
        </Box>
    );
}

export default function PatientsPage() {
    const navigate = useNavigate();
    // Search, sort and page live in the URL so the list survives refreshes and can be shared.
    const [params, setParams] = useSearchParams();
    const [search, setSearch] = useState(params.get("q") ?? "");
    const [dialogOpen, setDialogOpen] = useState(false);
    const debouncedSearch = useDebouncedValue(search);

    const page = Number(params.get("page") ?? 1);
    const limit = Number(params.get("limit") ?? 10);
    const sort = (params.get("sort") as Sort | null) ?? "newest";
    const status = (params.get("status") as StatusFilter | null) ?? undefined;

    const updateParams = (changes: Record<string, string | number | null>) => {
        setParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                Object.entries(changes).forEach(([key, value]) =>
                    value === null || value === "" ? next.delete(key) : next.set(key, String(value)),
                );
                return next;
            },
            { replace: true },
        );
    };

    const patientsQuery = usePatientList({ page, limit, sort, status, search: debouncedSearch || undefined });

    return (
        <>
            <PageHeader
                title="Patients"
                subtitle="Search patients, review their latest vitals and open a chart."
                actions={
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Register patient
                    </Button>
                }
            />

            <Card>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ p: 2 }}>
                    <SearchField
                        value={search}
                        onChange={(value) => {
                            setSearch(value);
                            updateParams({ q: value, page: null });
                        }}
                        placeholder="Search by name or MRN"
                    />
                    <TextField
                        select
                        size="small"
                        label="Sort by"
                        value={sort}
                        onChange={(event) => updateParams({ sort: event.target.value, page: null })}
                        sx={{ minWidth: 180 }}
                    >
                        <MenuItem value="newest">Newest first</MenuItem>
                        <MenuItem value="oldest">Oldest first</MenuItem>
                        <MenuItem value="name">Name (A–Z)</MenuItem>
                    </TextField>
                    <TextField
                        select
                        size="small"
                        label="Status"
                        value={status ?? ""}
                        onChange={(event) => updateParams({ status: event.target.value, page: null })}
                        sx={{ minWidth: 180 }}
                        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                    >
                        <MenuItem value="">All patients</MenuItem>
                        {STATUS_FILTERS.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                                {option.label}
                            </MenuItem>
                        ))}
                    </TextField>
                </Stack>

                {patientsQuery.isError ? (
                    <ErrorState
                        message={getErrorMessage(patientsQuery.error)}
                        onRetry={() => patientsQuery.refetch()}
                    />
                ) : (
                    <TableContainer>
                        <Table aria-label="Patients">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Patient</TableCell>
                                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                                        Age / Gender
                                    </TableCell>
                                    <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                        Blood group
                                    </TableCell>
                                    <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                        Latest vitals
                                    </TableCell>
                                    <TableCell>Status</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {patientsQuery.isPending
                                    ? Array.from({ length: 5 }, (_, i) => (
                                          <TableRow key={i}>
                                              <TableCell colSpan={5}>
                                                  <Skeleton height={36} />
                                              </TableCell>
                                          </TableRow>
                                      ))
                                    : patientsQuery.data.data.map((patient) => {
                                          return (
                                              <TableRow
                                                  key={patient.id}
                                                  hover
                                                  onClick={() => navigate(`/patients/${patient.id}`)}
                                                  onKeyDown={(event) =>
                                                      event.key === "Enter" && navigate(`/patients/${patient.id}`)
                                                  }
                                                  tabIndex={0}
                                                  sx={{ cursor: "pointer" }}
                                                  aria-label={`Open ${patient.fullName}`}
                                              >
                                                  <TableCell>
                                                      <Typography sx={{ fontWeight: 600 }}>
                                                          {patient.fullName}
                                                      </Typography>
                                                      <Typography variant="body2" color="text.secondary">
                                                          {patient.mrn}
                                                      </Typography>
                                                  </TableCell>
                                                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                                                      {ageFromDob(patient.dateOfBirth)} yrs ·{" "}
                                                      {capitalize(patient.gender)}
                                                  </TableCell>
                                                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                                      {patient.bloodGroup ?? "—"}
                                                  </TableCell>
                                                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                                      <LatestVitals patient={patient} />
                                                  </TableCell>
                                                  <TableCell>
                                                      {patient.vitalStatus ? (
                                                          <VitalStatusChip status={patient.vitalStatus} />
                                                      ) : (
                                                          "—"
                                                      )}
                                                  </TableCell>
                                              </TableRow>
                                          );
                                      })}
                            </TableBody>
                        </Table>
                        {patientsQuery.data?.data.length === 0 && (
                            <EmptyState
                                title={debouncedSearch || status ? "No patients match your filters" : "No patients yet"}
                                description={
                                    debouncedSearch || status
                                        ? "Try a different search or status."
                                        : "Register the first patient to get started."
                                }
                            />
                        )}
                    </TableContainer>
                )}

                <TablePagination
                    component="div"
                    count={patientsQuery.data?.meta.total ?? 0}
                    page={page - 1}
                    onPageChange={(_, next) => updateParams({ page: next + 1 })}
                    rowsPerPage={limit}
                    onRowsPerPageChange={(event) => updateParams({ limit: event.target.value, page: null })}
                    rowsPerPageOptions={[10, 25, 50]}
                />
            </Card>

            <PatientFormDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
        </>
    );
}
