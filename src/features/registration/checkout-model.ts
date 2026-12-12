export type Step = 'info' | 'tickets' | 'details' | 'discount' | 'payment' | 'confirmation'

export const STEPS: [Step, string][] = [
  ['info', 'Event info'], ['tickets', 'Tickets'], ['details', 'Attendee details'],
  ['discount', 'Discount'], ['payment', 'Payment'], ['confirmation', 'Confirmation'],
]

export interface OrderLine {
  id: string
  label: string
  cents: number
}

/** Picks readable text for an arbitrary brand color. */
export function readableOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#FFFFFF'
  const n = parseInt(m[1], 16)
  const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
  return lum > 0.4 ? '#0E1525' : '#FFFFFF'
}
