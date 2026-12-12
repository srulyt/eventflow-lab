import { Fragment, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BellRing,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Download,
  FilePenLine,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Star,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, StatusPill, TrackBadge, TrackDot } from '@/components/shared/Page'
import {
  useCreateSession,
  useEventDetail,
  useImportSessions,
  useOrganizerSessions,
  useUpdateEvent,
  useUpdateSession,
} from '@/api/hooks'
import type { OrganizerSessionDto, SessionFormat, SessionLevel } from '@/api/types'
import {
  addMinutesUtc,
  formatEventDateTimeFull,
  formatEventDayKey,
  formatEventDayLong,
  formatEventDayShort,
  formatEventTime,
  formatEventTimeRange,
  localToUtcIso,
  minutesSince15MinTick,
} from '@/lib/time'
import { downloadCsv, parseCsv } from '@/lib/csv'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { usePrototypeStore } from '@/prototype/store'

interface SessionFormState {
  title: string
  abstract: string
  speakersText: string
  track: string
  tagsText: string
  format: SessionFormat
  level: SessionLevel
  roomId: string
  date: string
  startClock: string
  endClock: string
  roomCapacity: string
  reservationRequired: boolean
}

interface ParsedImportRow {
  rowNum: number
  sessionId?: string
  date: string
  start_time: string
  end_time: string
  track: string
  title: string
  format: SessionFormat
  level: SessionLevel
  speaker_company: string
  room: string
  room_capacity: number | null
  error?: string
}

const VALID_FORMATS: SessionFormat[] = ['Talk', 'Workshop', 'Panel', 'Keynote', 'Meal', 'Networking']
const VALID_LEVELS: SessionLevel[] = ['Intro', 'Intermediate', 'Advanced', 'All']

const SAMPLE_IMPORT_CSV = `session_id,date,start_time,track,title,format,level,speaker_company,room,room_capacity
SDW-001,2027-05-18,09:30,Data Engineering,Modern lakehouse architecture,Talk,Intermediate,Tern Analytics,Main Hall,200
SDW-002,2027-05-18,10:45,Analytics & BI,Metric governance in practice,Workshop,Intro,Quantive,Main Hall,200`

export function OrganizerSessionsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { clockIso } = usePrototypeStore()

  const [dayFilter, setDayFilter] = useState<string>('all')
  const [trackFilter, setTrackFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'startTime', desc: false }])

  // Side sheet state (Add / Edit)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingSession, setEditingSession] = useState<OrganizerSessionDto | null>(null)
  const [form, setForm] = useState<SessionFormState>({
    title: '',
    abstract: '',
    speakersText: '',
    track: '',
    tagsText: '',
    format: 'Talk',
    level: 'Intermediate',
    roomId: '',
    date: '',
    startClock: '10:00',
    endClock: '10:50',
    roomCapacity: '',
    reservationRequired: false,
  })

  // CSV Import dialog state
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')

  const { data: eventData, isLoading: eventLoading } = useEventDetail(eventId)
  const {
    data: sessions,
    isLoading: sessionsLoading,
    isError,
    error,
    refetch,
  } = useOrganizerSessions(eventId, {
    day: dayFilter,
    track: trackFilter,
    q: searchQuery,
  })

  // Unfiltered sessions to derive day chips cleanly
  const { data: allSessions } = useOrganizerSessions(eventId)

  const createSession = useCreateSession(eventId ?? '')
  const updateSession = useUpdateSession(eventId ?? '')
  const importSessions = useImportSessions(eventId ?? '')
  const updateEvent = useUpdateEvent(eventId ?? '')

  const event = eventData?.event
  const account = eventData?.account
  const rooms = eventData?.rooms ?? []
  const timeZone = event?.timeZone ?? 'America/Chicago'

  const availableDays = useMemo(() => {
    const set = new Set<string>()
    for (const s of allSessions ?? []) {
      set.add(formatEventDayKey(s.startTime, timeZone))
    }
    return Array.from(set).sort()
  }, [allSessions, timeZone])

  const openAddSheet = () => {
    const defaultRoom = rooms[0]
    setEditingSession(null)
    setForm({
      title: '',
      abstract: '',
      speakersText: '',
      track: event?.tracks[0] ?? 'Main Program',
      tagsText: '',
      format: 'Talk',
      level: 'Intermediate',
      roomId: defaultRoom?.id ?? '',
      date: event?.startDate ?? '2027-03-16',
      startClock: '10:00',
      endClock: '10:50',
      roomCapacity: defaultRoom ? String(defaultRoom.capacity) : '',
      reservationRequired: false,
    })
    setSheetOpen(true)
  }

  const openEditSheet = (session: OrganizerSessionDto) => {
    setEditingSession(session)
    setForm({
      title: session.title,
      abstract: session.abstract,
      speakersText: session.speakers
        .map((sp) => `${sp.name} | ${sp.role} | ${sp.company}`)
        .join('\n'),
      track: session.track,
      tagsText: session.tags.join(', '),
      format: session.format,
      level: session.level,
      roomId: session.roomId,
      date: formatEventDayKey(session.startTime, timeZone),
      startClock: formatEventTime(session.startTime, timeZone),
      endClock: formatEventTime(session.endTime, timeZone),
      roomCapacity: session.roomCapacity !== null ? String(session.roomCapacity) : '',
      reservationRequired: session.reservationRequired,
    })
    setSheetOpen(true)
  }

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      toast.error('Session title is required')
      return
    }
    const startTime = localToUtcIso(form.date, form.startClock, timeZone)
    const endTime = localToUtcIso(form.date, form.endClock, timeZone)
    if (endTime <= startTime) {
      toast.error('End time must be after start time')
      return
    }
    const capacityNum = form.roomCapacity.trim() ? Number(form.roomCapacity) : null
    if (capacityNum !== null && (Number.isNaN(capacityNum) || capacityNum < 1)) {
      toast.error('Room capacity must be a positive number or left blank')
      return
    }
    const speakers = form.speakersText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, role = 'Speaker', company = ''] = line.split('|').map((p) => p.trim())
        return { name, role, company, isModerator: editingSession?.speakers.find((speaker) => speaker.name === name)?.isModerator }
      })
    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    try {
      if (editingSession) {
        await updateSession.mutateAsync({
          sessionId: editingSession.id,
          patch: {
            title: form.title.trim(),
            abstract: form.abstract.trim(),
            speakers,
            track: form.track,
            tags,
            format: form.format,
            level: form.level,
            roomId: form.roomId,
            startTime,
            endTime,
            roomCapacity: capacityNum,
            reservationRequired: capacityNum ? form.reservationRequired : false,
          },
        })
        toast.success('Session updated')
      } else {
        await createSession.mutateAsync({
          title: form.title.trim(),
          abstract: form.abstract.trim(),
          speakers,
          track: form.track,
          tags,
          format: form.format,
          level: form.level,
          roomId: form.roomId,
          startTime,
          endTime,
          roomCapacity: capacityNum,
          reservationRequired: capacityNum ? form.reservationRequired : false,
        })
        toast.success('Session added to catalog')
      }
      setSheetOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save session')
    }
  }

  const handleExportCsv = () => {
    const rows = (sessions ?? []).map((s) => ({
      session_id: s.id,
      date: formatEventDayKey(s.startTime, timeZone),
      start_time: formatEventTime(s.startTime, timeZone),
      end_time: formatEventTime(s.endTime, timeZone),
      title: s.title,
      track: s.track,
      format: s.format,
      level: s.level,
      room: s.roomName,
      room_capacity: s.roomCapacity ?? '',
      interest_stars: s.interestStars,
      reservation_required: s.reservationRequired ? 'yes' : 'no',
    }))
    downloadCsv(rows, `${event?.slug ?? 'event'}-sessions.csv`)
    toast.success(`Exported ${rows.length} sessions to CSV`)
  }

  const parsedImportRows = useMemo<ParsedImportRow[]>(() => {
    if (!importText.trim()) return []
    const parsed = parseCsv<Record<string, string>>(importText.trim())
    return parsed.data.map((r, idx) => {
      const title = (r.title || '').trim()
      const date = (r.date || '').trim()
      const start_time = (r.start_time || '').trim()
      const end_time = (r.end_time || '').trim()
      const track = (r.track || '').trim() || 'General'
      const room = (r.room || '').trim() || 'Main Hall'
      const rawFormat = (r.format || 'Talk').trim() as SessionFormat
      const format: SessionFormat = VALID_FORMATS.includes(rawFormat) ? rawFormat : 'Talk'
      const rawLevel = (r.level || 'Intermediate').trim() as SessionLevel
      const level: SessionLevel = VALID_LEVELS.includes(rawLevel) ? rawLevel : 'Intermediate'
      const capRaw = (r.room_capacity || '').trim()
      const room_capacity = capRaw ? Number(capRaw) : null

      const day = new Date(`${date}T12:00:00Z`)
      const isDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(day.getTime()) && day.toISOString().startsWith(date)
      const isTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/
      let rowErr = parsed.errors.find((e) => e.row === idx || e.row === undefined)?.message
      if (!rowErr && !title) rowErr = 'Missing title'
      else if (!rowErr && !isDate) rowErr = 'Invalid date (use YYYY-MM-DD)'
      else if (!rowErr && !isTime.test(start_time)) rowErr = 'Invalid start time (use HH:mm)'
      else if (!rowErr && end_time && (!isTime.test(end_time) || end_time <= start_time)) rowErr = 'End time must be later than start time'
      else if (!rowErr && !VALID_FORMATS.includes(rawFormat)) rowErr = 'Unknown session format'
      else if (!rowErr && !VALID_LEVELS.includes(rawLevel)) rowErr = 'Unknown session level'
      else if (!rowErr && room_capacity !== null && (!Number.isInteger(room_capacity) || room_capacity <= 0)) {
        rowErr = 'Invalid room_capacity'
      }

      return {
        rowNum: idx + 1,
        sessionId: (r.session_id || '').trim() || undefined,
        date,
        start_time,
        end_time,
        track,
        title,
        format,
        level,
        speaker_company: (r.speaker_company || '').trim(),
        room,
        room_capacity,
        error: rowErr,
      }
    })
  }, [importText])

  const validImportRows = parsedImportRows.filter((r) => !r.error)

  const handleConfirmImport = async () => {
    if (validImportRows.length === 0) return
    try {
      const payload = validImportRows.map((r) => {
        const startTime = localToUtcIso(r.date, r.start_time, timeZone)
        const endTime = r.end_time ? localToUtcIso(r.date, r.end_time, timeZone) : addMinutesUtc(startTime, r.format === 'Workshop' ? 65 : 50)
        return {
          sessionId: r.sessionId,
          title: r.title,
          track: r.track,
          format: r.format,
          level: r.level,
          roomName: r.room,
          roomCapacity: r.room_capacity,
          startTime,
          endTime,
          speakerCompany: r.speaker_company,
        }
      })
      const res = await importSessions.mutateAsync(payload)
      toast.success(`Imported ${res.importedCount} sessions`)
      setImportOpen(false)
      setImportText('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Import failed')
    }
  }

  const handlePublishCatalog = async () => {
    try {
      await updateEvent.mutateAsync({ catalogStatus: 'published', catalogPublishedAt: clockIso })
      toast.success('Session catalog published to Attendee Portal')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish catalog')
    }
  }

  const columns = useMemo<ColumnDef<OrganizerSessionDto>[]>(
    () => [
      {
        accessorKey: 'startTime',
        header: ({ column }) => <SortHeader column={column} label="Time" />,
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <div className="tabular text-sm font-semibold text-foreground">
              {formatEventTimeRange(row.original.startTime, row.original.endTime, timeZone)}
            </div>
            <div className="text-xs text-muted-foreground">{formatEventDayShort(row.original.startTime, timeZone)}</div>
          </div>
        ),
      },
      {
        accessorKey: 'title',
        header: ({ column }) => <SortHeader column={column} label="Session" />,
        cell: ({ row }) => (
          <div className="max-w-md min-w-64 whitespace-normal">
            <div className="leading-snug font-medium text-foreground">{row.original.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
              <span>{row.original.format}</span>
              <span aria-hidden="true">·</span>
              <span>{row.original.level}</span>
              {row.original.reservationRequired && (
                <StatusPill tone="info" dot={false} className="ml-1 px-2 py-0 text-[0.6875rem]">
                  Reservation {row.original.reservedCount}/{row.original.roomCapacity}
                </StatusPill>
              )}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'track',
        header: ({ column }) => <SortHeader column={column} label="Track" />,
        cell: ({ row }) => <TrackBadge track={row.original.track} tracks={event?.tracks} />,
      },
      {
        accessorKey: 'roomName',
        header: ({ column }) => <SortHeader column={column} label="Room" />,
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <div className="text-sm text-foreground">{row.original.roomName}</div>
            <div className="text-xs text-muted-foreground">{row.original.roomLevel}</div>
          </div>
        ),
      },
      {
        accessorKey: 'roomCapacity',
        sortUndefined: 'last',
        header: ({ column }) => <SortHeader column={column} label="Capacity" align="right" />,
        cell: ({ row }) => (
          <div className="tabular text-right text-sm text-[#3B4455]">
            {row.original.roomCapacity !== null ? formatNumber(row.original.roomCapacity) : '—'}
          </div>
        ),
      },
      {
        accessorKey: 'interestStars',
        header: ({ column }) => (
          <SortHeader
            column={column}
            align="right"
            label={
              <span className="inline-flex items-center gap-1">
                Interest
                <Star className="size-3.5 fill-primary text-primary" aria-label="stars" />
              </span>
            }
          />
        ),
        cell: ({ row }) => (
          <div className="tabular text-right text-sm font-semibold text-foreground">
            {formatNumber(row.original.interestStars)}
          </div>
        ),
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="text-right">
            <Button
              variant="ghost"
              size="sm"
              className="text-primary hover:bg-accent hover:text-primary-hover"
              onClick={(e) => {
                e.stopPropagation()
                openEditSheet(row.original)
              }}
              aria-label={`Edit ${row.original.title}`}
            >
              <Pencil />
              Edit
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timeZone, event?.tracks],
  )

  const table = useReactTable({
    data: sessions ?? [],
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const dayCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of allSessions ?? []) {
      const key = formatEventDayKey(s.startTime, timeZone)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [allSessions, timeZone])

  const visibleDayCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of sessions ?? []) {
      const key = formatEventDayKey(s.startTime, timeZone)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [sessions, timeZone])

  const minsAgo = minutesSince15MinTick(clockIso)
  const subtitleDay =
    dayFilter !== 'all' ? formatEventDayLong(localToUtcIso(dayFilter, '12:00', timeZone), timeZone) : 'All days'
  const groupByDay = sorting[0]?.id === 'startTime'
  const hasFilters = searchQuery.trim() !== '' || trackFilter !== 'all' || dayFilter !== 'all'

  if (eventLoading) return <LoadingState rows={8} label="Loading sessions" />

  const catalogStatusLabel =
    event?.catalogStatus === 'published'
      ? 'Published'
      : event?.catalogStatus === 'scheduled'
        ? 'Scheduled to publish'
        : 'Draft'

  let previousDay = ''

  return (
    <div>
      <PageHeader
        eyebrow={event?.name}
        title="Sessions"
        titleAdornment={
          event && (
            <StatusPill
              tone={
                event.catalogStatus === 'published' ? 'success' : event.catalogStatus === 'scheduled' ? 'info' : 'warning'
              }
            >
              {catalogStatusLabel}
            </StatusPill>
          )
        }
        description={
          <>
            {subtitleDay} | Interest updated {minsAgo === 0 ? 'just now' : `${minsAgo} min ago`}
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={handleExportCsv}>
              <Download />
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload />
              Import CSV
            </Button>
            <Button onClick={openAddSheet}>
              <Plus />
              Add session
            </Button>
          </>
        }
      />

      {event && event.catalogStatus !== 'published' && (
        <div
          className={cn(
            'mb-5 flex flex-col gap-4 rounded-xl border px-5 py-4 sm:flex-row sm:items-center',
            event.catalogStatus === 'scheduled' ? 'border-[#C9D9FB] bg-info-soft/70' : 'border-[#F3D9A8] bg-warning-soft/70',
          )}
        >
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5',
              event.catalogStatus === 'scheduled' ? 'bg-accent text-primary' : 'bg-warning-soft text-warning',
            )}
          >
            {event.catalogStatus === 'scheduled' ? <CalendarClock /> : <FilePenLine />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-foreground">
              {event.catalogStatus === 'scheduled' ? 'Catalog scheduled to publish' : 'Catalog is a draft'}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {event.catalogStatus === 'scheduled' && event.catalogPublishedAt
                ? `Agenda planning opens to attendees ${formatEventDateTimeFull(event.catalogPublishedAt, timeZone)}. Publish now to open it immediately.`
                : 'Attendees can’t see sessions yet. Publish the catalog when the program is ready.'}
            </p>
          </div>
          <Button disabled={updateEvent.isPending} onClick={() => void handlePublishCatalog()} className="shrink-0">
            Publish catalog
          </Button>
        </div>
      )}

      <section aria-label="Session catalog" className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="space-y-3 border-b border-border/80 px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-56 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search session titles"
                aria-label="Search session titles"
                className="pr-8 pl-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <Select value={trackFilter} onValueChange={setTrackFilter}>
              <SelectTrigger className="w-56" aria-label="Filter by track">
                <SelectValue placeholder="All tracks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tracks</SelectItem>
                {(event?.tracks ?? []).map((tr) => (
                  <SelectItem key={tr} value={tr}>
                    <TrackDot track={tr} tracks={event?.tracks} />
                    {tr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('')
                  setTrackFilter('all')
                  setDayFilter('all')
                }}
              >
                Clear filters
              </Button>
            )}

            <div className="tabular ml-auto text-sm text-muted-foreground" aria-live="polite">
              {sessions ? (
                <>
                  <span className="font-semibold text-foreground">{sessions.length}</span>{' '}
                  {sessions.length === 1 ? 'session' : 'sessions'}
                </>
              ) : (
                ''
              )}
            </div>
          </div>

          <ToggleGroup
            type="single"
            value={dayFilter}
            onValueChange={(v) => v && setDayFilter(v)}
            aria-label="Filter by day"
            className="scrollbar-none flex w-full justify-start gap-1.5 overflow-x-auto"
          >
            {[{ key: 'all', label: 'All days', count: allSessions?.length ?? 0 }, ...availableDays.map((d) => ({
              key: d,
              label: formatEventDayShort(localToUtcIso(d, '12:00', timeZone), timeZone),
              count: dayCounts.get(d) ?? 0,
            }))].map((d) => (
              <ToggleGroupItem
                key={d.key}
                value={d.key}
                className="h-8 shrink-0 gap-1.5 rounded-full! border border-border px-3 text-[0.8125rem] font-medium text-[#3B4455] data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
              >
                {d.label}
                <span className="tabular text-xs text-muted-foreground">{d.count}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {sessionsLoading ? (
          <LoadingState rows={8} label="Loading sessions table" className="px-4" />
        ) : isError ? (
          <div className="p-5">
            <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
          </div>
        ) : (sessions ?? []).length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Search />}
              title={searchQuery.trim() ? `No sessions match “${searchQuery.trim()}”` : hasFilters ? 'No sessions for these filters' : 'No sessions in this event yet'}
              description={
                searchQuery.trim()
                  ? 'Session search matches titles only. Try clearing filters or searching by a word in the title.'
                  : hasFilters
                    ? 'Try another day or track.'
                    : 'Add your first session or import a draft schedule CSV to build the catalog.'
              }
              action={
                hasFilters ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('')
                      setTrackFilter('all')
                      setDayFilter('all')
                    }}
                  >
                    {searchQuery.trim() ? 'Clear search' : 'Clear filters'}
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
                      <Upload />
                      Import CSV
                    </Button>
                    <Button size="sm" onClick={openAddSheet}>
                      <Plus />
                      Add session
                    </Button>
                  </div>
                )
              }
            />
          </div>
        ) : (
          <Table containerClassName="max-h-[calc(100vh-var(--proto-offset,0px)-13rem)] min-h-80 overflow-auto scrollbar-thin" aria-label="Organizer sessions">
            <TableHeader className="sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]">
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id} className="hover:bg-transparent">
                  {hg.headers.map((header) => {
                    const sorted = header.column.getIsSorted()
                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                        className="bg-[#F3F5F8]"
                      >
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => {
                const dayKey = formatEventDayKey(row.original.startTime, timeZone)
                const showDayHeader = groupByDay && dayKey !== previousDay
                previousDay = dayKey
                return (
                  <Fragment key={row.id}>
                    {showDayHeader && (
                      <TableRow className="bg-[#FAFBFC] hover:bg-[#FAFBFC]">
                        <TableCell colSpan={columns.length} className="py-2">
                          <span className="text-xs font-semibold tracking-wide text-[#3B4455] uppercase">
                            {formatEventDayLong(row.original.startTime, timeZone)}
                          </span>
                          <span className="tabular ml-2 text-xs text-muted-foreground">
                            {visibleDayCounts.get(dayKey) ?? 0} sessions
                          </span>
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow className="cursor-pointer" onClick={() => openEditSheet(row.original)}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/80 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Star className="size-3.5 fill-primary text-primary" aria-hidden="true" />
            Interest = attendees who have starred the session (current count). Capacity is entered by the organizer.
          </span>
        </div>
      </section>

      {/* Add / Edit Session Side Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
          <SheetHeader className="border-b border-border px-6 py-5">
            <SheetTitle className="text-lg">{editingSession ? 'Edit session' : 'Add session'}</SheetTitle>
            <SheetDescription>
              {editingSession ? editingSession.title : 'Add a new session to the event catalog.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveSession} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-7 overflow-y-auto px-6 py-5 scrollbar-thin">
              {editingSession && (
                <div className="flex gap-3 rounded-lg border border-[#C9D9FB] bg-info-soft/70 p-3 text-sm text-[#1E3A8A]">
                  <BellRing className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p>
                    Changing time or room notifies attendees who starred this session in the next hourly batch. Editing
                    title or abstract sends no alert.
                  </p>
                </div>
              )}

              <FormSection title="Details">
                <div className="space-y-1.5">
                  <Label htmlFor="sess-title">Title</Label>
                  <Input
                    id="sess-title"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sess-abstract">Abstract</Label>
                  <Textarea
                    id="sess-abstract"
                    rows={4}
                    value={form.abstract}
                    onChange={(e) => setForm((f) => ({ ...f, abstract: e.target.value }))}
                  />
                </div>
              </FormSection>

              <FormSection title="Classification">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-track">Track</Label>
                    <Select value={form.track} onValueChange={(val) => setForm((f) => ({ ...f, track: val }))}>
                      <SelectTrigger id="sess-track" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(event?.tracks ?? ['Main Program']).map((tr) => (
                          <SelectItem key={tr} value={tr}>
                            <TrackDot track={tr} tracks={event?.tracks} />
                            {tr}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-format">Format</Label>
                    <Select
                      value={form.format}
                      onValueChange={(val) => setForm((f) => ({ ...f, format: val as SessionFormat }))}
                    >
                      <SelectTrigger id="sess-format" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VALID_FORMATS.map((fmt) => (
                          <SelectItem key={fmt} value={fmt}>
                            {fmt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-level">Level</Label>
                    <Select
                      value={form.level}
                      onValueChange={(val) => setForm((f) => ({ ...f, level: val as SessionLevel }))}
                    >
                      <SelectTrigger id="sess-level" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VALID_LEVELS.map((lvl) => (
                          <SelectItem key={lvl} value={lvl}>
                            {lvl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-tags">Tags (comma-separated)</Label>
                    <Input
                      id="sess-tags"
                      value={form.tagsText}
                      onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
                      placeholder="llm, finops, intermediate"
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection title="Speakers">
                <div className="space-y-1.5">
                  <Label htmlFor="sess-speakers">Speakers (one per line: Name | Role | Company)</Label>
                  <Textarea
                    id="sess-speakers"
                    rows={3}
                    value={form.speakersText}
                    onChange={(e) => setForm((f) => ({ ...f, speakersText: e.target.value }))}
                    placeholder="Hannah Lindholm | Staff Data Engineer | Tern Analytics"
                  />
                </div>
              </FormSection>

              <FormSection title="Schedule & room">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-date">Date</Label>
                    <Input
                      id="sess-date"
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-start">Start</Label>
                    <Input
                      id="sess-start"
                      type="time"
                      required
                      value={form.startClock}
                      onChange={(e) => setForm((f) => ({ ...f, startClock: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-end">End</Label>
                    <Input
                      id="sess-end"
                      type="time"
                      required
                      value={form.endClock}
                      onChange={(e) => setForm((f) => ({ ...f, endClock: e.target.value }))}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Times are in the event time zone ({timeZone}).</p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sess-room">Room</Label>
                    <Select
                      value={form.roomId}
                      onValueChange={(rid) => {
                        const chosen = rooms.find((r) => r.id === rid)
                        setForm((f) => ({
                          ...f,
                          roomId: rid,
                          roomCapacity: chosen ? String(chosen.capacity) : f.roomCapacity,
                        }))
                      }}
                    >
                      <SelectTrigger id="sess-room" className="w-full">
                        <SelectValue placeholder="Select room" />
                      </SelectTrigger>
                      <SelectContent>
                        {rooms.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name} ({r.level}, {r.capacity} seats)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sess-cap">Room capacity (optional)</Label>
                    <Input
                      id="sess-cap"
                      type="number"
                      min={1}
                      placeholder="Blank = unspecified"
                      value={form.roomCapacity}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          roomCapacity: e.target.value,
                          reservationRequired: e.target.value ? f.reservationRequired : false,
                        }))
                      }
                    />
                  </div>
                </div>
              </FormSection>

              {/* Reservation required: only with the add-on, and only when capacity is set */}
              {account?.hasReservationsAddon && (
                <FormSection title="Session Reservations">
                  <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="sess-res" className="text-sm font-medium">
                        Reservation required
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {form.roomCapacity.trim()
                          ? 'Attendees must reserve a seat up to room capacity. Reservations close 1 hour before start.'
                          : 'Enter a room capacity above to enable Session Reservations.'}
                      </p>
                    </div>
                    <Switch
                      id="sess-res"
                      disabled={!form.roomCapacity.trim()}
                      checked={form.reservationRequired}
                      onCheckedChange={(checked) => setForm((f) => ({ ...f, reservationRequired: checked }))}
                    />
                  </div>
                </FormSection>
              )}
            </div>

            <SheetFooter className="flex-row justify-end gap-2 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createSession.isPending || updateSession.isPending}>
                {editingSession ? 'Save changes' : 'Create session'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* CSV Import Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Import sessions from CSV</DialogTitle>
            <DialogDescription>
              Upload or paste a CSV with columns: session_id, date, start_time, track, title, format, level,
              speaker_company, room, room_capacity.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <label
              htmlFor="sess-import-file"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-muted/40 px-6 py-6 text-center transition-colors hover:border-primary hover:bg-accent/50 focus-within:ring-2 focus-within:ring-ring"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-card text-primary shadow-card">
                <FileSpreadsheet className="size-5" />
              </span>
              <span className="text-sm font-medium text-foreground">Choose a CSV file</span>
              <span className="text-xs text-muted-foreground">or paste rows below. Nothing is uploaded anywhere.</span>
              <input
                id="sess-import-file"
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  setImportText(await file.text())
                }}
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="sess-import-text">CSV rows</Label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setImportText(SAMPLE_IMPORT_CSV)}>
                  Load sample CSV
                </Button>
              </div>
              <Textarea
                id="sess-import-text"
                rows={5}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Paste CSV rows here..."
                className="font-mono text-xs"
              />
            </div>

            {parsedImportRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-foreground">
                    Preview ({validImportRows.length} valid of {parsedImportRows.length} rows)
                  </span>
                  {parsedImportRows.length - validImportRows.length > 0 && (
                    <StatusPill tone="danger">
                      {parsedImportRows.length - validImportRows.length} rows have validation errors
                    </StatusPill>
                  )}
                </div>
                <div className="overflow-hidden rounded-lg border border-border">
                  <Table containerClassName="max-h-56 overflow-auto">
                    <TableHeader className="sticky top-0">
                      <TableRow className="hover:bg-transparent">
                        <TableHead>#</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Date / Time</TableHead>
                        <TableHead>Room</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedImportRows.map((r) => (
                        <TableRow key={r.rowNum}>
                          <TableCell className="tabular text-xs text-muted-foreground">{r.rowNum}</TableCell>
                          <TableCell className="text-sm font-medium">{r.title || '—'}</TableCell>
                          <TableCell className="tabular text-xs">
                            {r.date} {r.start_time}
                          </TableCell>
                          <TableCell className="text-xs">{r.room}</TableCell>
                          <TableCell className="text-xs">
                            {r.error ? (
                              <span className="inline-flex items-center gap-1 text-destructive">
                                <CircleAlert className="size-3.5" />
                                {r.error}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-success">
                                <CircleCheck className="size-3.5" />
                                Valid
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={validImportRows.length === 0 || importSessions.isPending}
              onClick={() => void handleConfirmImport()}
            >
              Import {validImportRows.length} {validImportRows.length === 1 ? 'session' : 'sessions'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SortHeader({
  column,
  label,
  align = 'left',
}: {
  column: {
    getIsSorted: () => false | 'asc' | 'desc'
    toggleSorting: (desc?: boolean) => void
  }
  label: React.ReactNode
  align?: 'left' | 'right'
}) {
  const sorted = column.getIsSorted()
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown
  return (
    <div className={cn(align === 'right' && 'text-right')}>
      <button
        type="button"
        className={cn(
          'inline-flex items-center gap-1 rounded uppercase hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          sorted && 'text-foreground',
        )}
        onClick={() => column.toggleSorting(sorted === 'asc')}
      >
        {label}
        <Icon className={cn('size-3.5', sorted ? 'text-primary' : 'text-[#9AA3B2]')} aria-hidden="true" />
      </button>
    </div>
  )
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}
