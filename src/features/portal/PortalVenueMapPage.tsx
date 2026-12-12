import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail } from '@/api/hooks'
import { cn } from '@/lib/utils'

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
  const highlightedRoom = searchParams.get('room') || ''

  const { data, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const rooms = useMemo(() => data?.rooms ?? [], [data?.rooms])

  const levels = useMemo(() => {
    const set = new Set<string>()
    for (const r of rooms) set.add(r.level)
    return Array.from(set).sort()
  }, [rooms])

  const initialLevel = useMemo(() => {
    if (highlightedRoom) {
      const match = rooms.find((r) => r.name.toLowerCase() === highlightedRoom.toLowerCase())
      if (match) return match.level
    }
    return levels[0] ?? 'L1'
  }, [highlightedRoom, rooms, levels])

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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-950">Venue map</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {data.event.venueName} · {data.event.city}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Reset zoom"
            onClick={() => setZoom(1)}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Level pills */}
      <div role="group" aria-label="Floor levels" className="flex flex-wrap items-center gap-2">
        {levels.map((lvl) => (
          <button
            key={lvl}
            type="button"
            aria-pressed={activeLevel === lvl}
            onClick={() => setSelectedLevel(lvl)}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium transition min-h-[36px]',
              activeLevel === lvl
                ? 'bg-[#2563EB] text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
            )}
          >
            Level {lvl}
          </button>
        ))}
        {highlightedRoom && (
          <Badge variant="outline" className="ml-auto border-[#2563EB] bg-blue-50 text-[#1D4ED8]">
            Highlighted: {highlightedRoom}
          </Badge>
        )}
      </div>

      {/* Scrollable zoomable SVG floor plan */}
      <div className="overflow-auto rounded-xl border border-neutral-200 bg-white p-4">
        <div
          style={{
            width: `${Math.round(zoom * 100)}%`,
            minWidth: '320px',
            transition: 'width 150ms ease',
          }}
        >
          <svg
            viewBox="0 0 720 420"
            className="h-auto w-full rounded-lg bg-neutral-50 border border-neutral-200"
            role="img"
            aria-label={`${data.event.venueName} Level ${activeLevel} floor plan`}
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
              {data.event.venueName} — Level {activeLevel} Concourse · Escalators & Registration
            </text>

            {/* Rooms (note: NEVER show capacity to attendees per Section 3.5!) */}
            {boxes.map((b) => {
              const isHighlighted =
                highlightedRoom && b.name.toLowerCase() === highlightedRoom.toLowerCase()
              return (
                <g key={b.name}>
                  <rect
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    rx="8"
                    fill={isHighlighted ? '#EFF6FF' : '#F8FAFC'}
                    stroke={isHighlighted ? '#2563EB' : '#94A3B8'}
                    strokeWidth={isHighlighted ? '3' : '1.5'}
                  />
                  <text
                    x={b.x + b.w / 2}
                    y={b.y + b.h / 2 + 5}
                    textAnchor="middle"
                    fill={isHighlighted ? '#1D4ED8' : '#0F172A'}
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
    </div>
  )
}
