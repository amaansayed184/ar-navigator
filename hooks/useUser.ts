import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getMe,
  updateProfile,
  deleteAccount,
  getPreferences,
  upsertPreferences,
  getReputation,
  getThemeAffinity,
  setThemeAffinity,
} from '@/services/users';
import { AuthService } from '@/services/auth';
import { UpdateProfileRequest, UpsertPreferencesRequest } from '@/types/api';

const STALE_TIME = 5 * 60 * 1000;

export function useMe() {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: () => getMe(),
    staleTime: STALE_TIME,
  });
}

export function usePreferences(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['user', 'preferences'],
    queryFn: () => getPreferences(),
    staleTime: STALE_TIME,
    enabled: options?.enabled,
  });
}

export function useReputation() {
  return useQuery({
    queryKey: ['user', 'reputation'],
    queryFn: () => getReputation(),
    staleTime: STALE_TIME,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => updateProfile(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
    },
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpsertPreferencesRequest) => upsertPreferences(body),
    onMutate: async (newPrefs) => {
      await queryClient.cancelQueries({ queryKey: ['user', 'preferences'] });
      const previous = queryClient.getQueryData(['user', 'preferences']);
      queryClient.setQueryData(['user', 'preferences'], (old: any) => ({
        ...old,
        data: { ...old?.data, ...newPrefs },
      }));
      return { previous };
    },
    onError: (err, newPrefs, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['user', 'preferences'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'preferences'] });
    },
  });
}

// Deletes the account server-side, then signs out locally — the backend
// doesn't invalidate the Supabase session on its own, so without this the
// authStore would still think the (now-deleted) user is logged in.
export function useDeleteAccount() {
  return useMutation({
    mutationFn: () => deleteAccount(),
    onSuccess: () => AuthService.signOut(),
  });
}

export function useThemeAffinity() {
  return useQuery({
    queryKey: ['user', 'theme-affinity'],
    queryFn: () => getThemeAffinity(),
    staleTime: STALE_TIME,
  });
}

export function useSetThemeAffinity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ themeId, weight }: { themeId: string; weight: number }) =>
      setThemeAffinity(themeId, weight),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'theme-affinity'] });
    },
  });
}
