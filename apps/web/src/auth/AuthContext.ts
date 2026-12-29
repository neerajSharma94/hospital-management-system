import { createContext, useContext } from "react";
import type { User } from "../api/types";

export const ME_QUERY_KEY = ["auth", "me"] as const;

export interface AuthContextValue {
    user: User | null;
    isLoading: boolean;
    login: (username: string, password: string) => Promise<User>;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
    return context;
}
