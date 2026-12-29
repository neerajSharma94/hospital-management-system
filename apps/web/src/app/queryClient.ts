import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

export function createQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                refetchOnWindowFocus: false,
                // Don't retry client errors such as 401/403/404; they won't fix themselves.
                retry: (failureCount, error) =>
                    !(error instanceof AxiosError && error.response && error.response.status < 500) && failureCount < 2,
            },
        },
    });
}
