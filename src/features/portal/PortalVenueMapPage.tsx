import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Check, DoorOpen, MapPin, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, Panel, StatusPill } from '@/components/shared/Page'
import { useEventDetail } from '@/api/hooks'
import { cn } from '@/lib/utils'
import { levelLabel } from './levelLabel'

interface MapRoomBox {
  name: string
  x: number
  y: number
  w: number
  h: number
}

export function PortalVenueMapPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [searchParams] = useSearchParams()
  const roomFromLink = searchParams.get('room') || ''
  const [pickedRoom, setPickedRoom] = useState<string | null>(null)
  const highlightedRoom = pickedRoom ?? roomFromLink

  const { data, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const rooms = useMemo(() => data?.rooms ?? [], [data?.rooms])

  const levels = useMemo(() => {
    const set = new Set<string>()
    for (const r of rooms) set.add(r.level)
    return Array.from(set).sort()
  }, [rooms])

  const initialLevel = useMemo(() => {
    if (roomFromLink) {
      const match = rooms.find((r) => r.name.toLowerCase() === roomFromLink.toLowerCase())
      if (match) return match.level
    }
    return levels[0] ?? 'L1'
  }, [roomFromLink, rooms, levels])

  const [selectedLevel, setSelectedLevel] = useState<string>('')
  const activeLevel = selectedLevel || initialLevel
  const [zoom, setZoom] = useState(1)

  const levelRooms = useMemo(
    () => rooms.filter((r) => r.level === activeLevel),
    [rooms, activeLevel],
  )

  // Deterministic architectural floor plan layout per level
  const boxes = useMemo<MapRoomBox[]>(() => {
    const cols = levelRooms.length <= 2 ? Math.max(1, levelRooms.length) : Math.min(3, levelRooms.length)
    const gap = 24
    const padX = 40
    const padY = 80
    const availW = 720 - padX * 2 - gap * (cols - 1)
    const boxW = Math.floor(availW / cols)
    const rows = Math.ceil(levelRooms.length / cols)
    const availH = 380 - padY - 40 - gap * Math.max(0, rows - 1)
    const boxH = Math.min(130, Math.max(76, Math.floor(availH / Math.max(1, rows))))

    return levelRooms.map((r, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      return {
        name: r.name,
        x: padX + col * (boxW + gap),
        y: padY + row * (boxH + gap),
        w: boxW,
        h: boxH,
      }
    })
  }, [levelRooms])

  if (isLoading) return <LoadingState rows={4} label="Loading venue map" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const isHighlighted = (name: string) =>
    Boolean(highlightedRoom) && name.toLowerCase() === highlightedRoom.toLowerCase()

  return (
    <div>
      <PageHeader
        eyebrow={data.event.name}
        title="Venue map"
        description={
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {data.event.venueName} · {data.event.city}
          </span>
        }
        className="mb-4"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <section
          aria-label="Floor plan"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-card"
        >
          {/* Level switcher + zoom */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
            <div className="-mx-1 max-w-full overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ToggleGroup
                type="single"
                aria-label="Floor levels"
                value={activeLevel}
                onValueChange={(next) => {
                  if (next) setSelectedLevel(next)
                }}
                className="w-max"
              >
                {levels.map((lvl) => (
                  <ToggleGroupItem
                    key={lvl}
                    value={lvl}
                    className="h-11 rounded-full border border-border-strong bg-card px-4 text-[0.8125rem] font-medium text-foreground hover:bg-muted data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary-hover sm:h-9"
                  >
                    {levelLabel(lvl)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                className="size-11 sm:size-9"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
              >
                <ZoomOut />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-11 sm:size-9"
                aria-label="Reset zoom"
                onClick={() => setZoom(1)}
              >
                <RotateCcw />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-11 sm:size-9"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
              >
                <ZoomIn />
              </Button>
            </div>
          </div>

          {/* Scrollable zoomable SVG floor plan */}
          <div className="overflow-auto bg-muted/50 p-3 sm:p-4">
            <div
              className="min-w-[560px] md:min-w-[320px]"
              style={{
                width: `${Math.round(zoom * 100)}%`,
                transition: 'width 150ms ease',
              }}
            >
              <svg
                viewBox="0 0 720 420"
                className="h-auto w-full rounded-lg border border-border bg-[#F8FAFC]"
                role="img"
                aria-label={`${data.event.venueName} ${levelLabel(activeLevel)} floor plan`}
              >
                {/* Outer building shell */}
                <rect
                  x="16"
                  y="16"
                  width="688"
                  height="388"
                  rx="10"
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="2"
                />
                {/* Concourse header */}
                <rect x="40" y="28" width="640" height="34" rx="6" fill="#F1F5F9" />
                <text
                  x="360"
                  y="50"
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Inter Variable, sans-serif"
                >
                  {data.event.venueName} — {levelLabel(activeLevel)} Concourse · Escalators & Registration
                </text>

                {/* Rooms (note: NEVER show capacity to attendees per Section 3.5!) */}
                {boxes.map((b) => {
                  const active = isHighlighted(b.name)
                  return (
                    <g key={b.name}>
                      <rect
                        x={b.x}
                        y={b.y}
                        width={b.w}
                        height={b.h}
                        rx="8"
                        fill={active ? '#EFF6FF' : '#F8FAFC'}
                        stroke={active ? '#2563EB' : '#94A3B8'}
                        strokeWidth={active ? '3' : '1.5'}
                      />
                      <text
                        x={b.x + b.w / 2}
                        y={b.y + b.h / 2 + 5}
                        textAnchor="middle"
                        fill={active ? '#1D4ED8' : '#0F172A'}
                        fontSize="15"
                        fontWeight="600"
                        fontFamily="Inter Variable, sans-serif"
                      >
                        {b.name}
                      </text>
                    </g>
                  )
                })}

                {/* Wayfinding legend */}
                <text
                  x="40"
                  y="394"
                  fill="#64748B"
                  fontSize="11"
                  fontFamily="Inter Variable, sans-serif"
                >
                  Restrooms & accessible elevators located along the north concourse on every level.
                </text>
              </svg>
            </div>
          </div>
        </section>

        <Panel
          title={`Rooms on ${levelLabel(activeLevel)}`}
          description="Tap a room to highlight it on the map."
          bodyClassName="p-2"
          actions={
            highlightedRoom ? (
              <StatusPill tone="info" dot={false}>
                Highlighted
              </StatusPill>
            ) : undefined
          }
        >
          {levelRooms.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">No rooms on this level.</p>
          ) : (
            <ul className="space-y-1">
              {levelRooms.map((r) => {
                const active = isHighlighted(r.name)
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPickedRoom(active ? '' : r.name)}
                      className={cn(
                        'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        active
                          ? 'bg-accent text-accent-foreground'
                          : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-lg',
                          active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {active ? <Check className="size-4" /> : <DoorOpen className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {levelLabel(r.level)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
