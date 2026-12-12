/**
 * Stable track colors. Each event's tracks map by position to this palette so a
 * track keeps the same color on every organizer and attendee screen. Violet is
 * intentionally excluded because it is reserved for prototype chrome.
 */
const TRACK_PALETTE = [
  '#2563EB', // blue
  '#0D9488', // teal
  '#D97706', // amber
  '#DB2777', // pink
  '#16A34A', // green
  '#EA580C', // orange
  '#0891B2', // cyan
  '#4F46E5', // indigo
] as const

function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

export function getTrackColor(track: string, tracks?: readonly string[]): string {
  const index = tracks?.indexOf(track) ?? -1
  if (index >= 0) return TRACK_PALETTE[index % TRACK_PALETTE.length]
  return TRACK_PALETTE[hashString(track) % TRACK_PALETTE.length]
}
