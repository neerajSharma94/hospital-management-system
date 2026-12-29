import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usersApi, type CreateUserBody, type ListUsersParams } from "../../api/endpoints";

export const staffKeys = {
    all: ["users"] as const,
    list: (params: ListUsersParams) => ["users", "list", params] as const,
};

export function useStaffList(params: ListUsersParams) {
    return useQuery({
        queryKey: staffKeys.list(params),
        queryFn: () => usersApi.list(params),
        placeholderData: keepPreviousData,
    });
}

export function useCreateStaff() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: CreateUserBody) => usersApi.create(body),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all }),
    });
}

export function useSetStaffActive() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => usersApi.update(id, { isActive }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all }),
    });
}
