import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import { IDEA_ID, type CreateShiftInput, type ShiftVolunteer, type VolunteerShift } from './types'

/** Typed hooks for the idea's mock API. Components use these, never the mock layer. */
const shiftsKey = (eventId: string | undefined) => ['ideas', IDEA_ID, 'shifts', eventId] as const

export function useVolunteerShifts(eventId: string | undefined) {
  return useQuery({
    queryKey: shiftsKey(eventId),
    queryFn: () => apiFetch<VolunteerShift[]>(`/ideas/${IDEA_ID}/events/${eventId}/shifts`),
    enabled: Boolean(eventId),
  })
}

export function useCreateShift(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateShiftInput) =>
      apiFetch<VolunteerShift>(`/ideas/${IDEA_ID}/events/${eventId}/shifts`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: shiftsKey(eventId) }),
  })
}

export function useShiftSignup(eventId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ shiftId, volunteer, leave }: { shiftId: string; volunteer: ShiftVolunteer; leave?: boolean }) =>
      leave
        ? apiFetch<VolunteerShift>(`/ideas/${IDEA_ID}/shifts/${shiftId}/volunteers/${volunteer.id}`, {
            method: 'DELETE',
          })
        : apiFetch<VolunteerShift>(`/ideas/${IDEA_ID}/shifts/${shiftId}/volunteers`, {
            method: 'POST',
            body: JSON.stringify(volunteer),
          }),
    onSuccess: () => qc.invalidateQueries({ queryKey: shiftsKey(eventId) }),
  })
}
