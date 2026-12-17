import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateHabitInput,
  HabitDto,
  HabitLogDto,
  HabitStatus,
  LogStatus,
  TrackerDto,
  UpdateHabitInput,
} from '@weekly-habits/shared';
import { api } from '@/lib/api';

export const habitKeys = {
  all: ['habits'] as const,
  tracker: (from: string, to: string) => ['tracker', from, to] as const,
};

export function useHabits() {
  return useQuery({ queryKey: habitKeys.all, queryFn: () => api<HabitDto[]>('/habits') });
}

export function useTracker(from: string, to: string) {
  return useQuery({
    queryKey: habitKeys.tracker(from, to),
    queryFn: () => api<TrackerDto>(`/tracker?from=${from}&to=${to}`),
  });
}

function useInvalidateHabits() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['habits'] }),
      qc.invalidateQueries({ queryKey: ['tracker'] }),
    ]);
}

export function useSaveHabit() {
  const invalidate = useInvalidateHabits();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CreateHabitInput | UpdateHabitInput }) =>
      id
        ? api<HabitDto>(`/habits/${id}`, { method: 'PATCH', body: input })
        : api<HabitDto>('/habits', { method: 'POST', body: input }),
    onSuccess: invalidate,
  });
}

export function useSetHabitStatus() {
  const invalidate = useInvalidateHabits();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: HabitStatus }) =>
      api<HabitDto>(`/habits/${id}/status`, { method: 'POST', body: { status } }),
    onSuccess: invalidate,
  });
}

export function useDeleteHabit() {
  const invalidate = useInvalidateHabits();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/habits/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}

interface CheckInVars {
  habitId: string;
  userId: string;
  date: string;
  /** null removes the check-in. */
  status: LogStatus | null;
}

const sameLog = (a: HabitLogDto, b: Omit<CheckInVars, 'status'>) =>
  a.habitId === b.habitId && a.userId === b.userId && a.date === b.date;

/**
 * One tap → the box is ticked immediately (optimistic) in every cached tracker
 * range; rolled back if the server refuses.
 */
export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation<
    unknown,
    Error,
    CheckInVars,
    { previous: [readonly unknown[], TrackerDto | undefined][] }
  >({
    mutationFn: ({ habitId, userId, date, status }) =>
      status
        ? api<HabitLogDto>(`/habits/${habitId}/logs`, {
            method: 'PUT',
            body: { userId, date, status },
          })
        : api<void>(`/habits/${habitId}/logs?userId=${userId}&date=${date}`, { method: 'DELETE' }),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['tracker'] });
      const previous = qc.getQueriesData<TrackerDto>({ queryKey: ['tracker'] });
      qc.setQueriesData<TrackerDto>({ queryKey: ['tracker'] }, (data) => {
        if (!data) return data;
        const logs = data.logs.filter((l) => !sameLog(l, vars));
        if (vars.status)
          logs.push({
            habitId: vars.habitId,
            userId: vars.userId,
            date: vars.date,
            status: vars.status,
          });
        return { ...data, logs };
      });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      context?.previous.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['tracker'] }),
  });
}
