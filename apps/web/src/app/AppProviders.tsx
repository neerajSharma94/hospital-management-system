import { CssBaseline, ThemeProvider } from "@mui/material";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { SnackbarProvider } from "notistack";
import { useState, type ReactNode } from "react";
import { AuthProvider } from "../auth/AuthProvider";
import { createQueryClient } from "./queryClient";
import { theme } from "./theme";

export function AppProviders({ children, queryClient }: { children: ReactNode; queryClient?: QueryClient }) {
    const [client] = useState(() => queryClient ?? createQueryClient());
    return (
        <ThemeProvider theme={theme} defaultMode="system">
            <CssBaseline enableColorScheme />
            <QueryClientProvider client={client}>
                <SnackbarProvider
                    maxSnack={3}
                    autoHideDuration={4000}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                >
                    <AuthProvider>{children}</AuthProvider>
                </SnackbarProvider>
            </QueryClientProvider>
        </ThemeProvider>
    );
}
