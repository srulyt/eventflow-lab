import { StatusPill, type PillTone } from '@/components/shared/Page'
import type { RegistrationRecord } from '@/api/types'

const STATUS_META: Record<RegistrationRecord['status'], { label: string; tone: PillTone }> = {
  confirmed: { label: 'Confirmed', tone: 'info' },
  checked_in: { label: 'Checked in', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  refunded: { label: 'Refunded', tone: 'warning' },
}

export function RegistrationStatusPill({ status }: { status: RegistrationRecord['status'] }) {
  const meta = STATUS_META[status]
  return <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
}
