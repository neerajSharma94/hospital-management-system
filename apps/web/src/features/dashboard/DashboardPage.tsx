import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import MonitorHeartOutlinedIcon from "@mui/icons-material/MonitorHeartOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";
import PersonalInjuryOutlinedIcon from "@mui/icons-material/PersonalInjuryOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmberOutlined";
import {
    Avatar,
    Box,
    Button,
    Card,
    CardContent,
    Grid,
    List,
    ListItem,
    ListItemAvatar,
    ListItemButton,
    ListItemText,
    Skeleton,
    Stack,
    Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { getErrorMessage } from "../../api/client";
import { dashboardApi } from "../../api/endpoints";
import { ROLE_LABELS, type ClinicalDashboard, type Role, type StaffDashboard, type Vitals } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { PageHeader } from "../../components/PageHeader";
import { StatTile } from "../../components/StatTile";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { VitalStatusChip } from "../../components/VitalStatusChip";
import { formatDate, formatRelative, initials } from "../../lib/format";
import { StatusBreakdown } from "./StatusBreakdown";

function greeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
}

function vitalsSummary(vitals?: Vitals) {
    if (!vitals) return "No readings";
    return [
        vitals.heartRate !== undefined && `HR ${vitals.heartRate}`,
        vitals.systolic !== undefined && `BP ${vitals.systolic}/${vitals.diastolic}`,
        vitals.spo2 !== undefined && `SpO₂ ${vitals.spo2}%`,
        vitals.temperatureC !== undefined && `${vitals.temperatureC.toFixed(1)}°C`,
    ]
        .filter(Boolean)
        .join(" · ");
}

function SectionCard({
    title,
    action,
    children,
}: {
    title: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <Card sx={{ height: "100%" }}>
            <CardContent>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                    <Typography variant="h6" component="h2">
                        {title}
                    </Typography>
                    {action}
                </Stack>
                {children}
            </CardContent>
        </Card>
    );
}

function ClinicalView({ data }: { data: ClinicalDashboard }) {
    const needsAttention = data.byStatus.critical + data.byStatus.warning;
    return (
        <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile label="Patients" value={data.totals.patients} icon={<PersonalInjuryOutlinedIcon />} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile
                    label="Needs attention"
                    value={needsAttention}
                    icon={<WarningAmberIcon />}
                    hint="Critical or abnormal vitals"
                />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile
                    label="Readings (24h)"
                    value={data.totals.readingsToday}
                    icon={<MonitorHeartOutlinedIcon />}
                />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile label="New this week" value={data.totals.newThisWeek} icon={<PersonAddAltOutlinedIcon />} />
            </Grid>

            <Grid size={12}>
                <SectionCard title="Patient status">
                    <StatusBreakdown byStatus={data.byStatus} />
                </SectionCard>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
                <SectionCard
                    title="Needs attention"
                    action={
                        <Button component={Link} to="/patients?status=critical" size="small">
                            View all
                        </Button>
                    }
                >
                    {data.attention.length === 0 ? (
                        <EmptyState title="All patients are stable" />
                    ) : (
                        <List disablePadding>
                            {data.attention.map((patient) => (
                                <ListItem key={patient.id} disablePadding>
                                    <ListItemButton
                                        component={Link}
                                        to={`/patients/${patient.id}`}
                                        sx={{ borderRadius: 2 }}
                                    >
                                        <ListItemText
                                            primary={patient.fullName}
                                            secondary={`${patient.mrn} · ${vitalsSummary(patient.latestVitals)}`}
                                        />
                                        {patient.vitalStatus && <VitalStatusChip status={patient.vitalStatus} />}
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        </List>
                    )}
                </SectionCard>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
                <SectionCard title="Recent readings">
                    {data.recentReadings.length === 0 ? (
                        <EmptyState title="No readings yet" />
                    ) : (
                        <List disablePadding>
                            {data.recentReadings.map((reading) => (
                                <ListItem key={reading.id} disablePadding>
                                    <ListItemButton
                                        component={Link}
                                        to={reading.patient ? `/patients/${reading.patient.id}` : "/patients"}
                                        sx={{ borderRadius: 2 }}
                                    >
                                        <ListItemText
                                            primary={reading.patient?.fullName ?? "Unknown patient"}
                                            secondary={`${vitalsSummary(reading)} · by ${reading.recordedBy?.fullName ?? "—"}`}
                                        />
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{ ml: 2, whiteSpace: "nowrap" }}
                                        >
                                            {formatRelative(reading.recordedAt)}
                                        </Typography>
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        </List>
                    )}
                </SectionCard>
            </Grid>
        </Grid>
    );
}

function StaffView({ data }: { data: StaffDashboard }) {
    return (
        <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile label="Staff accounts" value={data.totals.staff} icon={<GroupOutlinedIcon />} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile label="Active" value={data.totals.active} icon={<VerifiedUserOutlinedIcon />} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile label="Deactivated" value={data.totals.inactive} icon={<PersonOffOutlinedIcon />} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
                <StatTile
                    label="Patients registered"
                    value={data.totals.patients}
                    icon={<EventAvailableOutlinedIcon />}
                />
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
                <SectionCard title="Staff by role">
                    <List disablePadding>
                        {(Object.entries(data.byRole) as [Role, number][]).map(([role, count]) => (
                            <ListItem
                                key={role}
                                disableGutters
                                secondaryAction={<Typography sx={{ fontWeight: 600 }}>{count}</Typography>}
                            >
                                <ListItemText primary={`${ROLE_LABELS[role]}s`} />
                            </ListItem>
                        ))}
                    </List>
                </SectionCard>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
                <SectionCard
                    title="Recently added"
                    action={
                        <Button component={Link} to="/staff" size="small">
                            Manage staff
                        </Button>
                    }
                >
                    {data.recentStaff.length === 0 ? (
                        <EmptyState title="No staff yet" description="Add your first doctor or nurse." />
                    ) : (
                        <List disablePadding>
                            {data.recentStaff.map((staff) => (
                                <ListItem key={staff.id} disableGutters>
                                    <ListItemAvatar>
                                        <Avatar sx={{ fontSize: 14 }}>{initials(staff.fullName)}</Avatar>
                                    </ListItemAvatar>
                                    <ListItemText
                                        primary={staff.fullName}
                                        secondary={`${ROLE_LABELS[staff.role]} · joined ${formatDate(staff.createdAt)}`}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    )}
                </SectionCard>
            </Grid>
        </Grid>
    );
}

export default function DashboardPage() {
    const { user } = useAuth();
    const query = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.get, refetchInterval: 60_000 });

    return (
        <>
            <PageHeader
                title={`${greeting()}, ${user?.fullName.split(" ").slice(0, 2).join(" ") ?? ""}`}
                subtitle={user ? `Signed in as ${ROLE_LABELS[user.role]}` : undefined}
            />
            {query.isPending ? (
                <Grid container spacing={2}>
                    {Array.from({ length: 4 }, (_, i) => (
                        <Grid key={i} size={{ xs: 6, md: 3 }}>
                            <Skeleton variant="rounded" height={110} />
                        </Grid>
                    ))}
                    <Grid size={12}>
                        <Skeleton variant="rounded" height={260} />
                    </Grid>
                </Grid>
            ) : query.isError ? (
                <ErrorState message={getErrorMessage(query.error)} onRetry={() => query.refetch()} />
            ) : query.data.kind === "clinical" ? (
                <ClinicalView data={query.data} />
            ) : (
                <Box>
                    <StaffView data={query.data} />
                </Box>
            )}
        </>
    );
}
