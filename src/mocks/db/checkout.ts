import type { MockDatabase, TicketTypeRecord } from './schema'

export function ticketsAsOf(db: MockDatabase, eventId: string, nowIso: string) {
  const sales = new Map<string, number>()
  for (const registration of Object.values(db.registrations)) {
    if (registration.eventId === eventId && registration.registeredAt <= nowIso &&
        registration.status !== 'cancelled' && registration.status !== 'refunded') {
      sales.set(registration.ticketTypeId, (sales.get(registration.ticketTypeId) ?? 0) + 1)
    }
  }
  return Object.values(db.ticketTypes).filter((t) => t.eventId === eventId).map((t) => ({
    ...t, sold: sales.get(t.id) ?? 0,
  }))
}

export function checkoutPrice(db: MockDatabase, ticket: TicketTypeRecord, addonIds: string[], code?: string) {
  const addons = [...new Set(addonIds)].map((id) => db.addons[id])
  if (addons.some((addon) => addon?.eventId !== ticket.eventId)) {
    return { ok: false, error: 'An add-on was not found for this event.' } as const
  }
  const discount = code?.trim() ? Object.values(db.discountCodes).find((d) =>
    d.eventId === ticket.eventId && d.code === code.trim().toUpperCase()) : undefined
  if (code?.trim() && !discount) return { ok: false, error: 'Discount code not found.' } as const
  if (discount?.minQuantity && discount.minQuantity > 1) {
    return { ok: false, error: `${discount.code} requires ${discount.minQuantity} or more registrations. This checkout buys one ticket.` } as const
  }
  if (discount && (!discount.appliesToTicketTypeIds.includes(ticket.id) || discount.usedCount >= discount.usageLimit)) {
    return { ok: false, error: 'This discount is not available for the selected ticket.' } as const
  }
  const ticketCents = Math.round(ticket.priceCents * (1 - (discount?.percentOff ?? 0) / 100))
  return {
    ok: true as const,
    ticketCents,
    totalCents: ticketCents + addons.reduce((total, addon) => total + (addon?.priceCents ?? 0), 0),
    discount,
  }
}
