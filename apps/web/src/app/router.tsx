import { createBrowserRouter, type RouteObject } from "react-router";
import { CLINICIANS, STAFF_MANAGERS } from "../auth/permissions";
import { RequireAuth } from "../auth/RequireAuth";
import { AppLayout } from "../components/AppLayout";
import RouteErrorPage from "../features/errors/RouteErrorPage";
import { HomeRedirect } from "./HomeRedirect";

// Each page is its own chunk, so users only download the screens their role can open.
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
    Component: (await load()).default,
});

export const routes: RouteObject[] = [
    { path: "/login", lazy: page(() => import("../features/auth/LoginPage")), errorElement: <RouteErrorPage /> },
    {
        element: (
            <RequireAuth>
                <AppLayout />
            </RequireAuth>
        ),
        errorElement: <RouteErrorPage />,
        children: [
            { index: true, element: <HomeRedirect /> },
            { path: "dashboard", lazy: page(() => import("../features/dashboard/DashboardPage")) },
            {
                path: "staff",
                element: <RequireAuth roles={STAFF_MANAGERS} />,
                children: [{ index: true, lazy: page(() => import("../features/staff/StaffPage")) }],
            },
            {
                path: "patients",
                element: <RequireAuth roles={CLINICIANS} />,
                children: [
                    { index: true, lazy: page(() => import("../features/patients/PatientsPage")) },
                    { path: ":patientId", lazy: page(() => import("../features/patients/PatientDetailPage")) },
                ],
            },
            { path: "*", lazy: page(() => import("../features/errors/NotFoundPage")) },
        ],
    },
];

export const createRouter = () => createBrowserRouter(routes);
