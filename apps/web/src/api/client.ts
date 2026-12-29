import axios, { AxiosError } from "axios";
import type { ApiErrorBody } from "./types";

export const TOKEN_KEY = "hms.token";

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? "/api/v1",
    timeout: 15_000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** Lets the auth provider log the user out when any request comes back 401. */
export function onUnauthorized(listener: UnauthorizedListener) {
    unauthorizedListeners.add(listener);
    return () => {
        unauthorizedListeners.delete(listener);
    };
}

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiErrorBody>) => {
        const isLoginRequest = error.config?.url?.includes("/auth/login");
        if (error.response?.status === 401 && !isLoginRequest) {
            unauthorizedListeners.forEach((listener) => listener());
        }
        return Promise.reject(error);
    },
);

/** Extracts a human-readable message from an API error. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
    if (error instanceof AxiosError) {
        if (!error.response) return "Cannot reach the server. Check your connection.";
        return (error.response.data as ApiErrorBody | undefined)?.error?.message ?? fallback;
    }
    return error instanceof Error ? error.message : fallback;
}

/** Field-level validation errors from a 400 response, keyed by field path. */
export function getFieldErrors(error: unknown): Record<string, string> {
    if (!(error instanceof AxiosError)) return {};
    const details = (error.response?.data as ApiErrorBody | undefined)?.error?.details ?? [];
    return Object.fromEntries(details.map((detail) => [detail.path, detail.message]));
}
