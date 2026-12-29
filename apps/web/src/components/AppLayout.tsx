import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import KeyOutlinedIcon from "@mui/icons-material/KeyOutlined";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import PersonalInjuryOutlinedIcon from "@mui/icons-material/PersonalInjuryOutlined";
import {
    AppBar,
    Avatar,
    Box,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Toolbar,
    Typography,
} from "@mui/material";
import { useState, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { ROLE_LABELS, type Role } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { CLINICIANS, EVERYONE, STAFF_MANAGERS } from "../auth/permissions";
import { ChangePasswordDialog } from "../features/auth/ChangePasswordDialog";
import { initials } from "../lib/format";
import { ColorModeToggle } from "./ColorModeToggle";

const DRAWER_WIDTH = 240;

interface NavItem {
    to: string;
    label: string;
    icon: ReactNode;
    roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: <DashboardOutlinedIcon />, roles: EVERYONE },
    { to: "/patients", label: "Patients", icon: <PersonalInjuryOutlinedIcon />, roles: CLINICIANS },
    { to: "/staff", label: "Staff", icon: <PeopleAltOutlinedIcon />, roles: STAFF_MANAGERS },
];

export function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [passwordOpen, setPasswordOpen] = useState(false);

    if (!user) return null;
    const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

    const handleLogout = () => {
        setMenuAnchor(null);
        logout();
        navigate("/login", { replace: true });
    };

    const drawer = (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <Toolbar sx={{ gap: 1.5 }}>
                <LocalHospitalIcon color="primary" />
                <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
                    HMS
                </Typography>
            </Toolbar>
            <Divider />
            <List component="nav" aria-label="Main navigation" sx={{ px: 1, py: 2 }}>
                {items.map((item) => (
                    <ListItemButton
                        key={item.to}
                        component={NavLink}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        sx={{
                            borderRadius: 2,
                            mb: 0.5,
                            "&.active": {
                                bgcolor: "action.selected",
                                color: "primary.main",
                                "& .MuiListItemIcon-root": { color: "primary.main" },
                            },
                        }}
                    >
                        <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                        <ListItemText primary={item.label} />
                    </ListItemButton>
                ))}
            </List>
        </Box>
    );

    return (
        <Box sx={{ display: "flex", minHeight: "100vh" }}>
            <AppBar
                position="fixed"
                color="inherit"
                elevation={0}
                sx={{
                    width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
                    ml: { md: `${DRAWER_WIDTH}px` },
                    borderBottom: 1,
                    borderColor: "divider",
                }}
            >
                <Toolbar>
                    <IconButton
                        edge="start"
                        onClick={() => setMobileOpen(true)}
                        sx={{ mr: 1, display: { md: "none" } }}
                        aria-label="Open navigation"
                    >
                        <MenuIcon />
                    </IconButton>
                    <Box sx={{ flexGrow: 1 }} />
                    <ColorModeToggle />
                    <IconButton
                        onClick={(event) => setMenuAnchor(event.currentTarget)}
                        aria-label="Account menu"
                        aria-haspopup="menu"
                        sx={{ ml: 1 }}
                    >
                        <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: 14 }}>
                            {initials(user.fullName)}
                        </Avatar>
                    </IconButton>
                    <Menu
                        anchorEl={menuAnchor}
                        open={Boolean(menuAnchor)}
                        onClose={() => setMenuAnchor(null)}
                        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                        transformOrigin={{ horizontal: "right", vertical: "top" }}
                    >
                        <Box sx={{ px: 2, py: 1 }}>
                            <Typography sx={{ fontWeight: 600 }}>{user.fullName}</Typography>
                            <Typography variant="body2" color="text.secondary">
                                @{user.username} · {ROLE_LABELS[user.role]}
                            </Typography>
                        </Box>
                        <Divider />
                        <MenuItem
                            onClick={() => {
                                setMenuAnchor(null);
                                setPasswordOpen(true);
                            }}
                        >
                            <ListItemIcon>
                                <KeyOutlinedIcon fontSize="small" />
                            </ListItemIcon>
                            Change password
                        </MenuItem>
                        <MenuItem onClick={handleLogout}>
                            <ListItemIcon>
                                <LogoutIcon fontSize="small" />
                            </ListItemIcon>
                            Log out
                        </MenuItem>
                    </Menu>
                </Toolbar>
            </AppBar>

            <Box component="aside" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
                <Drawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={() => setMobileOpen(false)}
                    ModalProps={{ keepMounted: true }}
                    sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}
                >
                    {drawer}
                </Drawer>
                <Drawer
                    variant="permanent"
                    open
                    sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}
                >
                    {drawer}
                </Drawer>
            </Box>

            <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, sm: 3 } }}>
                <Toolbar />
                <Outlet />
            </Box>
            <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
        </Box>
    );
}
