import { useEffect } from 'react'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { useOutbox, useMyAgenda } from '@/api/hooks'
import { usePrototypeStore } from './store'
import { PRIYANKA_ATTENDEE_ID } from '@/prototype/personas'

/**
 * Watches the mock Outbox while the Attendee persona (Priyanka) is active and has web push on,
 * showing simulated in-portal push notification toasts (never the real Notification/Push APIs).
 */
export function PushToastListener() {
  const { personaId, eventId, clockIso, seenPushIds, markPushSeen } = usePrototypeStore()
  const isAttendee = personaId === 'attendee'
  const { data: outboxData } = useOutbox(isAttendee)
  const { data: agendaData } = useMyAgenda(isAttendee ? eventId : undefined, isAttendee ? PRIYANKA_ATTENDEE_ID : undefined)

  const pushEnabled = agendaData?.attendee?.webPushOptIn ?? false

  useEffect(() => {
    if (!isAttendee || !pushEnabled || !outboxData) return

    const relevant = outboxData.messages.filter(
      (m) =>
        m.channel === 'web_push' &&
        m.eventId === eventId &&
        m.includesAttendeeIds?.includes(PRIYANKA_ATTENDEE_ID) &&
        !seenPushIds.includes(m.id),
    )

    for (const msg of relevant.slice(0, 3)) {
      markPushSeen(msg.id)
      toast(msg.subject, {
        description: msg.body,
        icon: <Bell className="h-4 w-4 text-[#2563EB]" />,
        duration: 6000,
      })
    }
  }, [isAttendee, pushEnabled, outboxData, clockIso, eventId, seenPushIds, markPushSeen])

  return null
}
