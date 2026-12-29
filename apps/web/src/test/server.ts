import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { doctor, paginated, patients } from "./fixtures";

export const handlers = [
    http.get("*/api/v1/auth/me", () => HttpResponse.json(doctor)),
    http.get("*/api/v1/patients", ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        const filtered = status ? patients.filter((p) => (p.vitalStatus ?? "none") === status) : patients;
        return HttpResponse.json(paginated(filtered));
    }),
];

export const server = setupServer(...handlers);
