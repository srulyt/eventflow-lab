import { http, HttpResponse } from 'msw'
import { ideaApi, ideaError, ideaTable, nextIdeaId, openIdeaDb } from '@/mocks/ideas-kit'
import { IDEA_ID, type CreateShiftInput, type ShiftVolunteer, type VolunteerShift } from './types'

/** Mock API for the idea. All endpoints live under /api/v2/ideas/volunteer-shifts/. */
export const handlers = [
  http.get(ideaApi(IDEA_ID, '/events/:eventId/shifts'), async ({ params }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const shifts = Object.values(ideaTable<VolunteerShift>(ctx.db, IDEA_ID, 'shifts'))
      .filter((s) => s.eventId === params.eventId)
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.role.localeCompare(b.role))
    return HttpResponse.json(shifts)
  }),

  http.post(ideaApi(IDEA_ID, '/events/:eventId/shifts'), async ({ params, request }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const body = (await request.json()) as Partial<CreateShiftInput>
    if (!body.role?.trim() || !body.location?.trim()) {
      return ideaError(422, 'invalid_shift', 'Role and location are required.')
    }
    if (!body.startTime || !body.endTime || body.endTime <= body.startTime) {
      return ideaError(422, 'invalid_shift', 'End time must be after start time.')
    }
    if (!Number.isInteger(body.needed) || (body.needed ?? 0) < 1) {
      return ideaError(422, 'invalid_shift', 'Volunteers needed must be at least 1.')
    }
    const shifts = ideaTable<VolunteerShift>(ctx.db, IDEA_ID, 'shifts')
    const shift: VolunteerShift = {
      id: nextIdeaId('shift', shifts),
      eventId: String(params.eventId),
      role: body.role.trim(),
      location: body.location.trim(),
      startTime: body.startTime,
      endTime: body.endTime,
      needed: body.needed as number,
      volunteers: [],
    }
    shifts[shift.id] = shift
    await ctx.save()
    return HttpResponse.json(shift, { status: 201 })
  }),

  http.post(ideaApi(IDEA_ID, '/shifts/:shiftId/volunteers'), async ({ params, request }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const shift = ideaTable<VolunteerShift>(ctx.db, IDEA_ID, 'shifts')[String(params.shiftId)]
    if (!shift) return ideaError(404, 'not_found', 'Shift not found.')
    const volunteer = (await request.json()) as ShiftVolunteer
    if (shift.volunteers.some((v) => v.id === volunteer.id)) {
      return ideaError(409, 'already_signed_up', 'You are already signed up for this shift.')
    }
    if (shift.endTime <= ctx.nowIso) {
      return ideaError(422, 'shift_ended', 'This shift has already ended.')
    }
    if (shift.volunteers.length >= shift.needed) {
      return ideaError(409, 'shift_full', 'This shift is already fully staffed.')
    }
    shift.volunteers.push(volunteer)
    await ctx.save()
    return HttpResponse.json(shift)
  }),

  http.delete(ideaApi(IDEA_ID, '/shifts/:shiftId/volunteers/:volunteerId'), async ({ params }) => {
    const ctx = await openIdeaDb()
    if (ctx.err) return ctx.err
    const shift = ideaTable<VolunteerShift>(ctx.db, IDEA_ID, 'shifts')[String(params.shiftId)]
    if (!shift) return ideaError(404, 'not_found', 'Shift not found.')
    shift.volunteers = shift.volunteers.filter((v) => v.id !== params.volunteerId)
    await ctx.save()
    return HttpResponse.json(shift)
  }),
]
