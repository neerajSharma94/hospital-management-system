import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { TOKEN_KEY, onUnauthorized } from "../api/client";
import { authApi } from "../api/endpoints";
import type { User } from "../api/types";
import { AuthContext, ME_QUERY_KEY, type AuthContextValue } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));

    const meQuery = useQuery({
        queryKey: ME_QUERY_KEY,
        queryFn: authApi.me,
        enabled: Boolean(token),
        staleTime: 5 * 60_000,
        retry: false,
    });

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        queryClient.clear();
    }, [queryClient]);

    useEffect(() => onUnauthorized(logout), [logout]);

    const login = useCallback(
        async (username: string, password: string) => {
            const result = await authApi.login({ username, password });
            localStorage.setItem(TOKEN_KEY, result.token);
            queryClient.setQueryData<User>(ME_QUERY_KEY, result.user);
            setToken(result.token);
            return result.user;
        },
        [queryClient],
    );

    const value = useMemo<AuthContextValue>(
        () => ({
            user: token ? (meQuery.data ?? null) : null,
            isLoading: Boolean(token) && meQuery.isPending,
            login,
            logout,
        }),
        [token, meQuery.data, meQuery.isPending, login, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
