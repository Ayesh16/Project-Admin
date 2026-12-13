import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';

// Every server call the admin screens make, as React Query hooks.
//
// Query keys are arrays that start with the area, e.g. ['admin', 'queue', {page}].
// After a decision we invalidate by PREFIX (['admin', 'queue']), which refetches
// every page and filter of that list at once.

const list = (path, query) => api(path, { query }).then(({ data, meta }) => ({ ...data, meta }));

// Lists keep showing the previous page while the next one loads, so paging and
// filtering don't flash an empty table.
const listOptions = { placeholderData: keepPreviousData };

export const useStats = () =>
  useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api('/admin/stats').then((r) => r.data), refetchInterval: 60_000 });

export const useQueue = (params, options = {}) =>
  useQuery({
    queryKey: ['admin', 'queue', params],
    queryFn: () => list('/admin/moderation', params),
    // Several moderators share one queue; refresh it now and then so a listing
    // someone else just approved disappears without a manual reload.
    refetchInterval: 30_000,
    ...listOptions,
    ...options,
  });

export const useAllProperties = (params) =>
  useQuery({ queryKey: ['admin', 'properties', params], queryFn: () => list('/admin/properties', params), ...listOptions });

// Staff get the full document from the normal property endpoint (address line,
// moderation note and all), because the server checks their permission.
export const useProperty = (id) =>
  useQuery({ queryKey: ['admin', 'property', id], queryFn: () => api(`/properties/${id}`).then((r) => r.data.property) });

export const usePropertyHistory = (id) =>
  useQuery({
    queryKey: ['admin', 'history', id],
    queryFn: () => api(`/admin/properties/${id}/history`).then((r) => r.data.entries),
  });

export function useDecision(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, reason }) =>
      api(`/admin/properties/${id}/decision`, { method: 'POST', body: { action, reason: reason || undefined } }).then(
        (r) => r.data.property,
      ),
    onSuccess: (property) => {
      queryClient.setQueryData(['admin', 'property', id], property);
      for (const key of ['queue', 'properties', 'stats', 'history', 'audit']) {
        queryClient.invalidateQueries({ queryKey: ['admin', key] });
      }
    },
    // 409 = the listing changed under us (INVALID_STATUS or CONFLICT). Reload
    // it so the screen shows the real status and offers the right actions.
    onError: (err) => {
      if (err.status === 409) {
        queryClient.invalidateQueries({ queryKey: ['admin', 'property', id] });
        queryClient.invalidateQueries({ queryKey: ['admin', 'history', id] });
      }
    },
  });
}

export const useUsers = (params) =>
  useQuery({ queryKey: ['admin', 'users', params], queryFn: () => list('/admin/users', params), ...listOptions });

export function useSetUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, reason }) =>
      api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status, reason } }).then((r) => r.data.user),
    onSuccess: () => {
      for (const key of ['users', 'stats', 'audit']) queryClient.invalidateQueries({ queryKey: ['admin', key] });
    },
  });
}

// Reports, grouped by what was reported (a listing or a user).
export const useReports = (params) =>
  useQuery({ queryKey: ['admin', 'reports', params], queryFn: () => list('/admin/reports', params), refetchInterval: 60_000, ...listOptions });

// targetType in the URL is 'property' or 'user'.
export const useReportCase = (targetType, targetId) =>
  useQuery({
    queryKey: ['admin', 'reports', 'case', targetType, targetId],
    queryFn: () => api(`/admin/reports/${targetType}/${targetId}`).then((r) => r.data),
  });

export function useResolveReports(targetType, targetId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ outcome, note }) =>
      api(`/admin/reports/${targetType}/${targetId}/resolve`, { method: 'POST', body: { outcome, note } }).then((r) => r.data),
    // Refresh the case, the lists, the badge count and the history. A 409
    // (someone else resolved them first) also needs the fresh case.
    onSettled: () => {
      for (const key of ['reports', 'stats', 'history', 'audit']) queryClient.invalidateQueries({ queryKey: ['admin', key] });
    },
  });
}

export const useAudit = (params) =>
  useQuery({ queryKey: ['admin', 'audit', params], queryFn: () => list('/admin/audit', params), ...listOptions });
