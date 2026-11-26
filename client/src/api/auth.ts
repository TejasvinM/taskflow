import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, isUnauthorized } from './client';
import { queryKeys } from './queryKeys';
import type { ThemePreference, User } from '@/types';

export interface LoginInput {
  email: string;
  password: string;
}
export interface RegisterInput extends LoginInput {
  name: string;
}
export interface UpdateMeInput {
  name?: string;
  theme?: ThemePreference;
}

async function fetchMe(): Promise<User | null> {
  try {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  } catch (err) {
    if (isUnauthorized(err)) return null; // not logged in is a normal state, not an error
    throw err;
  }
}

export function useMeQuery() {
  return useQuery({ queryKey: queryKeys.me, queryFn: fetchMe, staleTime: 5 * 60_000 });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LoginInput) =>
      (await api.post<{ user: User }>('/auth/login', input)).data.user,
    onSuccess: (user) => qc.setQueryData(queryKeys.me, user),
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: RegisterInput) =>
      (await api.post<{ user: User }>('/auth/register', input)).data.user,
    onSuccess: (user) => qc.setQueryData(queryKeys.me, user),
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout');
    },
    onSuccess: () => {
      qc.removeQueries({ queryKey: queryKeys.tasks.all });
      qc.setQueryData(queryKeys.me, null);
    },
  });
}

export function useUpdateMeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateMeInput) =>
      (await api.patch<{ user: User }>('/auth/me', input)).data.user,
    onSuccess: (user) => qc.setQueryData(queryKeys.me, user),
  });
}
