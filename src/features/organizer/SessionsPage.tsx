import { useMemo, useState } from 'react'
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
  ArrowUpDown,
  Download,
  Pencil,
  Plus,
  Search,
  Star,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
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
        header: ({ column }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Time
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <div className="text-xs font-medium text-neutral-900 tabular-nums">
              {formatEventTimeRange(row.original.startTime, row.original.endTime, timeZone)}
            </div>
            <div className="text-[11px] text-neutral-500">
              {formatEventDayShort(row.original.startTime, timeZone)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Session
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="max-w-sm">
            <div className="font-medium text-neutral-900">{row.original.title}</div>
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-0.5">
              <span>{row.original.format}</span>
              <span>·</span>
              <span>{row.original.level}</span>
              {row.original.reservationRequired && (
                <>
                  <span>·</span>
                  <span className="text-[#1D4ED8] font-medium">
                    Reservation ({row.original.reservedCount}/{row.original.roomCapacity})
                  </span>
                </>
              )}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'track',
        header: ({ column }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Track
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
          </button>
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="font-normal bg-neutral-100 text-neutral-700">
            {row.original.track}
          </Badge>
        ),
      },
      {
        accessorKey: 'roomName',
        header: ({ column }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Room
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap text-sm text-neutral-700">
            {row.original.roomName}{' '}
            <span className="text-xs text-neutral-400">({row.original.roomLevel})</span>
          </div>
        ),
      },
      {
        accessorKey: 'roomCapacity',
        header: ({ column }) => (
          <div className="text-right">
            <button
              type="button"
              className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            >
              Capacity
              <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
            </button>
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right tabular-nums text-sm text-neutral-700">
            {row.original.roomCapacity ?? '—'}
          </div>
        ),
      },
      {
        accessorKey: 'interestStars',
        header: ({ column }) => (
          <div className="text-right">
            <button
              type="button"
              className="inline-flex items-center gap-1 font-medium hover:text-neutral-950"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            >
              <span>Interest</span>
              <Star className="h-3.5 w-3.5 fill-[#2563EB] text-[#2563EB]" />
              <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
            </button>
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right tabular-nums text-sm font-semibold text-neutral-900">
            {row.original.interestStars}
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="text-right">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => openEditSheet(row.original)}
              aria-label={`Edit ${row.original.title}`}
            >
              <Pencil className="h-3.5 w-3.5 mr-1" />
              Edit
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timeZone],
  )

  const table = useReactTable({
    data: sessions ?? [],
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const minsAgo = minutesSince15MinTick(clockIso)
  const subtitleDay =
    dayFilter !== 'all'
      ? formatEventDayLong(localToUtcIso(dayFilter, '12:00', timeZone), timeZone)
      : 'All days'

  if (eventLoading) return <LoadingState rows={8} label="Loading sessions" />

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-neutral-950">Sessions</h1>
            {event && (
              <Badge
                variant={event.catalogStatus === 'published' ? 'secondary' : 'outline'}
                className={
                  event.catalogStatus === 'published'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : event.catalogStatus === 'scheduled'
                      ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                      : 'text-neutral-600'
                }
              >
                {event.catalogStatus === 'published'
                  ? 'Published'
                  : event.catalogStatus === 'scheduled'
                    ? 'Scheduled to publish'
                    : 'Draft'}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            {subtitleDay} | Interest updated {minsAgo === 0 ? 'just now' : `${minsAgo} min ago`}
            {event?.catalogStatus === 'scheduled' && event.catalogPublishedAt && (
              <span className="ml-2 text-neutral-500">
                · Opens {formatEventDateTimeFull(event.catalogPublishedAt, timeZone)}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {event && event.catalogStatus !== 'published' && (
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-300 text-emerald-800 hover:bg-emerald-50"
              disabled={updateEvent.isPending}
              onClick={() => void handlePublishCatalog()}
            >
              Publish catalog
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4 mr-1.5" />
            Import CSV
          </Button>
          <Button size="sm" onClick={openAddSheet}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add session
          </Button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-neutral-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search session titles"
            aria-label="Search session titles"
            className="pl-8"
          />
        </div>

        <Select value={dayFilter} onValueChange={setDayFilter}>
          <SelectTrigger className="w-44" aria-label="Filter by day">
            <SelectValue placeholder="All days" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All days</SelectItem>
            {availableDays.map((d) => (
              <SelectItem key={d} value={d}>
                {formatEventDayShort(localToUtcIso(d, '12:00', timeZone), timeZone)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={trackFilter} onValueChange={setTrackFilter}>
          <SelectTrigger className="w-52" aria-label="Filter by track">
            <SelectValue placeholder="All tracks" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tracks</SelectItem>
            {(event?.tracks ?? []).map((tr) => (
              <SelectItem key={tr} value={tr}>
                {tr}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="ml-auto text-xs text-neutral-500" aria-live="polite">
          {sessions ? `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}` : ''}
        </div>
      </div>

      {/* Data table */}
      {sessionsLoading ? (
        <LoadingState rows={8} label="Loading sessions table" />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : (sessions ?? []).length === 0 ? (
        <EmptyState
          title={
            searchQuery.trim()
              ? `No sessions match “${searchQuery.trim()}”`
              : 'No sessions in this event yet'
          }
          description={
            searchQuery.trim()
              ? 'Session search matches titles only. Try clearing filters or searching by a word in the title.'
              : 'Add your first session or import a draft schedule CSV to build the catalog.'
          }
          action={
            searchQuery.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery('')}>
                Clear search
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
                  <Upload className="h-4 w-4 mr-1.5" />
                  Import CSV
                </Button>
                <Button size="sm" onClick={openAddSheet}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add session
                </Button>
              </div>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-neutral-200">
          <Table containerClassName="max-h-[68vh] overflow-auto" aria-label="Organizer sessions">
            <TableHeader className="sticky top-0 z-10 bg-neutral-50 shadow-[0_1px_0_0_rgba(0,0,0,0.06)]">
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => (
                    <TableHead key={header.id} className="text-xs text-neutral-600">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-neutral-50/90">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-2.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Required footnote */}
      <p className="text-xs text-neutral-500">
        Interest = attendees who have starred the session (current count). Capacity is entered by the organizer.
      </p>

      {/* Add / Edit Session Side Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingSession ? 'Edit session' : 'Add session'}</SheetTitle>
            <SheetDescription>
              {editingSession
                ? 'Changing time or room notifies attendees who starred this session in the next hourly batch. Editing title or abstract sends no alert.'
                : 'Add a new session to the event catalog.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveSession} className="space-y-4 px-4 py-3">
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
                rows={3}
                value={form.abstract}
                onChange={(e) => setForm((f) => ({ ...f, abstract: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Track</Label>
                <Select
                  value={form.track}
                  onValueChange={(val) => setForm((f) => ({ ...f, track: val }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(event?.tracks ?? ['Main Program']).map((tr) => (
                      <SelectItem key={tr} value={tr}>
                        {tr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Format</Label>
                <Select
                  value={form.format}
                  onValueChange={(val) => setForm((f) => ({ ...f, format: val as SessionFormat }))}
                >
                  <SelectTrigger>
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Level</Label>
                <Select
                  value={form.level}
                  onValueChange={(val) => setForm((f) => ({ ...f, level: val as SessionLevel }))}
                >
                  <SelectTrigger>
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

            <div className="grid grid-cols-3 gap-2">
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Room</Label>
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
                  <SelectTrigger>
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

            {/* Reservation required: only with the add-on, and only when capacity is set */}
            {account?.hasReservationsAddon && (
              <div className="flex items-center justify-between rounded-md border border-neutral-200 p-3">
                <div className="space-y-0.5 pr-3">
                  <Label htmlFor="sess-res" className="text-sm font-medium">
                    Reservation required
                  </Label>
                  <p className="text-xs text-neutral-500">
                    {form.roomCapacity.trim()
                      ? 'Attendees must reserve a seat up to room capacity. Reservations close 1 hour before start.'
                      : 'Enter a room capacity above to enable Session Reservations.'}
                  </p>
                </div>
                <Switch
                  id="sess-res"
                  disabled={!form.roomCapacity.trim()}
                  checked={form.reservationRequired}
                  onCheckedChange={(checked) =>
                    setForm((f) => ({ ...f, reservationRequired: checked }))
                  }
                />
              </div>
            )}

            <SheetFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createSession.isPending || updateSession.isPending}
              >
                {editingSession ? 'Save changes' : 'Create session'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* CSV Import Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import sessions from CSV</DialogTitle>
            <DialogDescription>
              Upload or paste a CSV with columns: session_id, date, start_time, track, title, format, level, speaker_company, room, room_capacity.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="file"
                accept=".csv,text/csv"
                className="max-w-xs"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  setImportText(await file.text())
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setImportText(SAMPLE_IMPORT_CSV)}
              >
                Load sample CSV
              </Button>
            </div>

            <Textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste CSV rows here..."
              className="font-mono text-xs"
            />

            {parsedImportRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800">
                    Preview ({validImportRows.length} valid of {parsedImportRows.length} rows)
                  </span>
                  {parsedImportRows.length - validImportRows.length > 0 && (
                    <span className="text-red-600 font-medium">
                      {parsedImportRows.length - validImportRows.length} rows have validation errors
                    </span>
                  )}
                </div>
                <div className="max-h-48 overflow-auto rounded border border-neutral-200">
                  <Table>
                    <TableHeader className="bg-neutral-50">
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">Title</TableHead>
                        <TableHead className="text-xs">Date / Time</TableHead>
                        <TableHead className="text-xs">Room</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedImportRows.map((r) => (
                        <TableRow key={r.rowNum}>
                          <TableCell className="text-xs">{r.rowNum}</TableCell>
                          <TableCell className="text-xs font-medium">{r.title || '—'}</TableCell>
                          <TableCell className="text-xs">
                            {r.date} {r.start_time}
                          </TableCell>
                          <TableCell className="text-xs">{r.room}</TableCell>
                          <TableCell className="text-xs">
                            {r.error ? (
                              <span className="text-red-600">{r.error}</span>
                            ) : (
                              <span className="text-emerald-700">Valid</span>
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
