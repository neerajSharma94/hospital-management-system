import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import type { Role } from "../api/types";
import { FullPageLoader } from "../components/FullPageLoader";
import { ForbiddenPage } from "../features/errors/ForbiddenPage";
import { useAuth } from "./AuthContext";

interface RequireAuthProps {
    roles?: Role[];
    children?: ReactNode;
}

/** Guards a route (wrapping children, or as a layout route rendering an <Outlet />): sends guests to /login and shows a 403 page to users without the right role. */
export function RequireAuth({ roles, children }: RequireAuthProps) {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <FullPageLoader />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    if (roles && !roles.includes(user.role)) return <ForbiddenPage />;
    return children ?? <Outlet />;
}
