import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { PERMISSIONS } from '../config/labels.js';

// Who is logged in? Same idea as the customer site: GET /auth/me, cached under
// ['auth', 'me'], so the React Query cache IS the global "current user" state.
//
// The difference: this app is for STAFF only. "Staff" is not a list of roles
// here; it is one permission, admin:portal. If a new staff role is added on the
// server, this app needs no change.

export const ME_KEY = ['auth', 'me'];

async function fetchMe() {
  try {
    const { data } = await api('/auth/me');
    return data; // { user, permissions }
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

export function useAuth() {
  const { data, isPending } = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 5 * 60 * 1000, retry: false });
  const permissions = data?.permissions ?? [];
  const can = (permission) => permissions.includes(permission);
  return {
    user: data?.user ?? null,
    isStaff: can(PERMISSIONS.ADMIN_PORTAL),
    isLoading: isPending,
    can,
  };
}

export class NotStaffError extends Error {
  constructor() {
    super('This account cannot use the admin portal.');
    this.code = 'NOT_STAFF';
  }
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credentials) => {
      const { data } = await api('/auth/login', { method: 'POST', body: credentials });
      // A buyer's password is correct, but they have no business here. Log them
      // straight back out, so the browser is not left holding a session the
      // user did not mean to start in this app.
      if (!data.permissions.includes(PERMISSIONS.ADMIN_PORTAL)) {
        await api('/auth/logout', { method: 'POST' }).catch(() => {});
        throw new NotStaffError();
      }
      return data;
    },
    onSuccess: (identity) => {
      queryClient.removeQueries();
      queryClient.setQueryData(ME_KEY, identity);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    // Log out locally even if the request failed (e.g. the session had already
    // expired): the screen must never keep showing staff data.
    onSettled: () => {
      queryClient.removeQueries();
      queryClient.setQueryData(ME_KEY, null);
    },
  });
}
