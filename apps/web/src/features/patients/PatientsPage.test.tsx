import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../test/render";
import PatientsPage from "./PatientsPage";

const routes = [
    { path: "/patients", element: <PatientsPage /> },
    { path: "/patients/:patientId", element: <h1>Patient chart</h1> },
];

describe("PatientsPage", () => {
    it("lists patients with their status and latest vitals", async () => {
        renderRoutes({ path: "/patients", routes });
        const row = await screen.findByRole("row", { name: /Open Vikram Nair/ });
        expect(within(row).getByText("P-000001")).toBeInTheDocument();
        expect(within(row).getByText("Critical")).toBeInTheDocument();
        expect(within(row).getByText(/118 bpm/)).toBeInTheDocument();
        expect(
            within(screen.getByRole("row", { name: /Open Lakshmi Reddy/ })).getByText("No readings yet"),
        ).toBeInTheDocument();
    });

    it("filters by status from the URL", async () => {
        renderRoutes({ path: "/patients?status=none", routes });
        expect(await screen.findByRole("row", { name: /Open Lakshmi Reddy/ })).toBeInTheDocument();
        expect(screen.queryByRole("row", { name: /Open Vikram Nair/ })).not.toBeInTheDocument();
    });

    it("opens a patient's chart when a row is clicked", async () => {
        const { router } = renderRoutes({ path: "/patients", routes });
        await userEvent.click(await screen.findByRole("row", { name: /Open Vikram Nair/ }));
        expect(await screen.findByRole("heading", { name: "Patient chart" })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe("/patients/p1");
    });
});
