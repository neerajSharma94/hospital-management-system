import AddIcon from "@mui/icons-material/Add";
import LockResetOutlinedIcon from "@mui/icons-material/LockResetOutlined";
import {
    Avatar,
    Box,
    Button,
    Card,
    Chip,
    IconButton,
    MenuItem,
    Skeleton,
    Stack,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useState } from "react";
import { getErrorMessage } from "../../api/client";
import { MANAGEABLE_ROLES, ROLE_LABELS, type Role, type User } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { PageHeader } from "../../components/PageHeader";
import { SearchField } from "../../components/SearchField";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { formatDate, formatRelative, initials } from "../../lib/format";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import { CreateStaffDialog } from "./CreateStaffDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { useSetStaffActive, useStaffList } from "./queries";

const ROLE_COLORS: Record<Role, "default" | "primary" | "secondary" | "info"> = {
    admin: "default",
    hospital_admin: "secondary",
    doctor: "primary",
    nurse: "info",
};

export default function StaffPage() {
    const { user } = useAuth();
    const { enqueueSnackbar } = useSnackbar();
    const [search, setSearch] = useState("");
    const [role, setRole] = useState<Role | "">("");
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [resetTarget, setResetTarget] = useState<User | null>(null);
    const debouncedSearch = useDebouncedValue(search);

    const staffQuery = useStaffList({
        page: page + 1,
        limit: rowsPerPage,
        search: debouncedSearch || undefined,
        role: role || undefined,
    });
    const setActive = useSetStaffActive();
    const roleOptions = user ? MANAGEABLE_ROLES[user.role] : [];

    const handleToggle = async (staff: User) => {
        try {
            await setActive.mutateAsync({ id: staff.id, isActive: !staff.isActive });
            enqueueSnackbar(`${staff.fullName} ${staff.isActive ? "deactivated" : "reactivated"}`, {
                variant: "success",
            });
        } catch (error) {
            enqueueSnackbar(getErrorMessage(error), { variant: "error" });
        }
    };

    return (
        <>
            <PageHeader
                title="Staff"
                subtitle="Create accounts and manage who can access the system."
                actions={
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Add staff
                    </Button>
                }
            />

            <Card>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ p: 2 }}>
                    <SearchField
                        value={search}
                        onChange={(value) => {
                            setSearch(value);
                            setPage(0);
                        }}
                        placeholder="Search by name or username"
                    />
                    <TextField
                        select
                        size="small"
                        label="Role"
                        value={role}
                        onChange={(event) => {
                            setRole(event.target.value as Role | "");
                            setPage(0);
                        }}
                        sx={{ minWidth: 180 }}
                        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                    >
                        <MenuItem value="">All roles</MenuItem>
                        {roleOptions.map((option) => (
                            <MenuItem key={option} value={option}>
                                {ROLE_LABELS[option]}
                            </MenuItem>
                        ))}
                    </TextField>
                </Stack>

                {staffQuery.isError ? (
                    <ErrorState message={getErrorMessage(staffQuery.error)} onRetry={() => staffQuery.refetch()} />
                ) : (
                    <TableContainer>
                        <Table aria-label="Staff members">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Name</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Last login</TableCell>
                                    <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Joined</TableCell>
                                    <TableCell align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {staffQuery.isPending
                                    ? Array.from({ length: 5 }, (_, i) => (
                                          <TableRow key={i}>
                                              <TableCell colSpan={5}>
                                                  <Skeleton height={36} />
                                              </TableCell>
                                          </TableRow>
                                      ))
                                    : staffQuery.data.data.map((staff) => (
                                          <TableRow key={staff.id} hover sx={{ opacity: staff.isActive ? 1 : 0.55 }}>
                                              <TableCell>
                                                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                                                      <Avatar sx={{ width: 36, height: 36, fontSize: 14 }}>
                                                          {initials(staff.fullName)}
                                                      </Avatar>
                                                      <Box>
                                                          <Typography sx={{ fontWeight: 600 }}>
                                                              {staff.fullName}
                                                          </Typography>
                                                          <Typography variant="body2" color="text.secondary">
                                                              @{staff.username}
                                                          </Typography>
                                                      </Box>
                                                  </Stack>
                                              </TableCell>
                                              <TableCell>
                                                  <Chip
                                                      size="small"
                                                      label={ROLE_LABELS[staff.role]}
                                                      color={ROLE_COLORS[staff.role]}
                                                      variant="outlined"
                                                  />
                                              </TableCell>
                                              <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                                  {staff.lastLoginAt ? formatRelative(staff.lastLoginAt) : "Never"}
                                              </TableCell>
                                              <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                                                  {formatDate(staff.createdAt)}
                                              </TableCell>
                                              <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                                                  <Tooltip title="Reset password">
                                                      <IconButton
                                                          onClick={() => setResetTarget(staff)}
                                                          aria-label={`Reset password for ${staff.fullName}`}
                                                      >
                                                          <LockResetOutlinedIcon />
                                                      </IconButton>
                                                  </Tooltip>
                                                  <Tooltip
                                                      title={
                                                          staff.isActive ? "Deactivate account" : "Reactivate account"
                                                      }
                                                  >
                                                      <Switch
                                                          checked={staff.isActive}
                                                          onChange={() => handleToggle(staff)}
                                                          disabled={
                                                              setActive.isPending &&
                                                              setActive.variables?.id === staff.id
                                                          }
                                                          slotProps={{
                                                              input: { "aria-label": `${staff.fullName} active` },
                                                          }}
                                                      />
                                                  </Tooltip>
                                              </TableCell>
                                          </TableRow>
                                      ))}
                            </TableBody>
                        </Table>
                        {staffQuery.data && staffQuery.data.data.length === 0 && (
                            <EmptyState
                                title={debouncedSearch || role ? "No staff match your filters" : "No staff yet"}
                                description={
                                    debouncedSearch || role
                                        ? "Try a different search or role."
                                        : "Add your first doctor or nurse."
                                }
                            />
                        )}
                    </TableContainer>
                )}

                <TablePagination
                    component="div"
                    count={staffQuery.data?.meta.total ?? 0}
                    page={page}
                    onPageChange={(_, next) => setPage(next)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(event) => {
                        setRowsPerPage(Number(event.target.value));
                        setPage(0);
                    }}
                    rowsPerPageOptions={[10, 25, 50]}
                />
            </Card>

            <CreateStaffDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
            <ResetPasswordDialog staff={resetTarget} onClose={() => setResetTarget(null)} />
        </>
    );
}
