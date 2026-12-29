import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import { TOKEN_KEY } from "../api/client";
import { AppProviders } from "../app/AppProviders";
import { createQueryClient } from "../app/queryClient";

interface Options {
    path?: string;
    routes: RouteObject[];
    authenticated?: boolean;
}

/** Renders routes inside the real providers with an in-memory router. */
export function renderRoutes({ path = "/", routes, authenticated = true }: Options) {
    if (authenticated) localStorage.setItem(TOKEN_KEY, "test-token");
    const queryClient = createQueryClient();
    queryClient.setDefaultOptions({ queries: { retry: false } });
    const router = createMemoryRouter(routes, { initialEntries: [path] });
    const utils = render(
        <AppProviders queryClient={queryClient}>
            <RouterProvider router={router} />
        </AppProviders>,
    );
    return { ...utils, router };
}
