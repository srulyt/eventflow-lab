import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Copy,
  Key,
  Link2,
  Plug,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
  Unplug,
  Webhook as WebhookIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/StateViews'
import { PageHeader, Panel, StatCard, StatusPill } from '@/components/shared/Page'
import {
  useAccountIntegrations,
  useCreateApiKey,
  useCreateWebhook,
  useEventDetail,
  useRevokeApiKey,
  useToggleWebhook,
  useUpdateIntegration,
} from '@/api/hooks'
import type { ApiKeyRecord, IntegrationRecord } from '@/api/types'
import { formatEventDateTimeFull } from '@/lib/time'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

const WEBHOOK_EVENT_OPTIONS = [
  'session.changed',
  'reservation.created',
  'reservation.cancelled',
] as const
type WebhookEventName = (typeof WEBHOOK_EVENT_OPTIONS)[number]

const PROVIDER_TILE: Record<IntegrationRecord['provider'], { monogram: string; className: string }> = {
  salesforce: { monogram: 'SF', className: 'bg-[#E0F2FE] text-[#075985]' },
  hubspot: { monogram: 'HS', className: 'bg-[#FFEDD5] text-[#9A3412]' },
  zoom: { monogram: 'Zm', className: 'bg-[#DBEAFE] text-[#1E40AF]' },
  teams: { monogram: 'Tm', className: 'bg-[#EDE9FE] text-[#5B21B6]' },
  stripe: { monogram: 'St', className: 'bg-[#E0E7FF] text-[#3730A3]' },
}

async function copyText(text: string, successMessage: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(successMessage)
  } catch {
    toast.info(text)
  }
}

export function OrganizerIntegrationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const eventQuery = useEventDetail(eventId)
  const eventData = eventQuery.data
  const accountId = eventData?.account.id
  const timeZone = eventData?.event.timeZone ?? 'America/Chicago'

  const { data, isLoading, isError, error, refetch } = useAccountIntegrations(accountId)
  const updateIntegration = useUpdateIntegration(accountId ?? '')
  const createApiKey = useCreateApiKey(accountId ?? '')
  const revokeApiKey = useRevokeApiKey(accountId ?? '')
  const createWebhook = useCreateWebhook(accountId ?? '')
  const toggleWebhook = useToggleWebhook(accountId ?? '')

  const [keyDialogOpen, setKeyDialogOpen] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [revealedKey, setRevealedKey] = useState<string | null>(null)
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyRecord | null>(null)

  const [webhookDialogOpen, setWebhookDialogOpen] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookEvents, setWebhookEvents] = useState<WebhookEventName[]>(['session.changed'])

  const [mappingFor, setMappingFor] = useState<string | null>(null)
  const [mappingDraft, setMappingDraft] = useState<{ source: string; target: string }[]>([])
  const [toDisconnect, setToDisconnect] = useState<IntegrationRecord | null>(null)

  if (eventQuery.isError)
    return <ErrorState message={eventQuery.error.message} onRetry={() => void eventQuery.refetch()} />
  if (isLoading || eventQuery.isLoading || !eventData)
    return <LoadingState rows={6} label="Loading integrations" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const setConnected = (intg: IntegrationRecord, connected: boolean) => {
    updateIntegration.mutate(
      { integrationId: intg.id, patch: { connected } },
      {
        onSuccess: () => {
          toast.success(`${intg.name} ${connected ? 'connected' : 'disconnected'}`)
          setToDisconnect(null)
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  const closeKeyDialog = () => {
    setKeyDialogOpen(false)
    setRevealedKey(null)
    setNewKeyName('')
  }

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKeyName.trim()) return
    createApiKey.mutate(newKeyName, {
      onSuccess: (created) => {
        setRevealedKey(created.plaintextOnce)
        setNewKeyName('')
        toast.success('Created demo REST API key')
      },
      onError: (err) => toast.error(err.message),
    })
  }

  const handleCreateWebhook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!webhookUrl.trim() || webhookEvents.length === 0) return
    createWebhook.mutate(
      { url: webhookUrl, events: webhookEvents },
      {
        onSuccess: () => {
          setWebhookUrl('')
          setWebhookEvents(['session.changed'])
          setWebhookDialogOpen(false)
          toast.success('Added webhook endpoint')
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  const mappingIntegration = data.integrations.find((i) => i.id === mappingFor) ?? null
  const connectedCount = data.integrations.filter((i) => i.connected).length
  const activeKeys = data.apiKeys.filter((k) => !k.revoked).length
  const activeWebhooks = data.webhooks.filter((w) => w.active).length

  return (
    <div>
      <PageHeader
        eyebrow={eventData.event.name}
        title="Integrations"
        titleAdornment={<StatusPill tone="warning">Simulated in this prototype</StatusPill>}
        description="Connect CRM, webinar, and payment providers (all connections in this prototype are simulated), manage REST API keys, and configure webhooks."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Connected apps"
          value={`${connectedCount} / ${data.integrations.length}`}
          icon={<Plug />}
          hint="Account-wide, shared by all events"
        />
        <StatCard
          label="Active API keys"
          value={formatNumber(activeKeys)}
          icon={<Key />}
          hint={`${data.apiKeys.length - activeKeys} revoked`}
        />
        <StatCard
          label="Active webhooks"
          value={formatNumber(activeWebhooks)}
          icon={<WebhookIcon />}
          hint={`${data.webhooks.length} configured`}
        />
      </div>

      <div className="space-y-8">
        {/* Connected apps */}
        <section className="space-y-3" aria-labelledby="apps-heading">
          <div>
            <h2 id="apps-heading" className="text-[0.9375rem] font-semibold text-foreground">
              Connected apps
            </h2>
            <p className="text-sm text-muted-foreground">
              Sync attendees and sessions with the tools your team already uses.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.integrations.map((intg) => {
              const tile = PROVIDER_TILE[intg.provider]
              return (
                <article
                  key={intg.id}
                  aria-label={intg.name}
                  className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                        tile.className,
                      )}
                    >
                      {tile.monogram}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[0.9375rem] font-semibold text-foreground">{intg.name}</h3>
                        {intg.modeLabel && (
                          <StatusPill tone="warning" dot={false}>
                            {intg.modeLabel}
                          </StatusPill>
                        )}
                      </div>
                      <div className="mt-1">
                        <StatusPill tone={intg.connected ? 'success' : 'neutral'}>
                          {intg.connected ? 'Connected' : 'Not connected'}
                        </StatusPill>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{intg.description}</p>
                  {intg.connected && intg.lastSyncAt && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Last sync {formatEventDateTimeFull(intg.lastSyncAt, timeZone)}
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    {intg.connected ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updateIntegration.isPending}
                        onClick={() => setToDisconnect(intg)}
                        aria-label={`Disconnect ${intg.name}`}
                      >
                        <Unplug data-icon="inline-start" />
                        Disconnect
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={updateIntegration.isPending}
                        onClick={() => setConnected(intg, true)}
                        aria-label={`Connect ${intg.name}`}
                      >
                        <Link2 data-icon="inline-start" />
                        Connect
                      </Button>
                    )}
                    {intg.provider === 'hubspot' && intg.propertyMappings && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setMappingDraft(intg.propertyMappings ?? [])
                          setMappingFor(intg.id)
                        }}
                      >
                        <Settings2 data-icon="inline-start" />
                        Edit mapping
                      </Button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* REST API keys */}
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Key className="size-4 text-primary" aria-hidden="true" />
              REST API keys
            </span>
          }
          description="Demo keys only. They never connect to a real EventFlow API."
          actions={
            <Button size="sm" onClick={() => setKeyDialogOpen(true)}>
              <Plus data-icon="inline-start" />
              Create key
            </Button>
          }
          bodyClassName="p-0"
        >
          {data.apiKeys.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Key />}
                title="No API keys yet"
                description="Create a demo key to see how a REST integration would be authenticated."
              />
            </div>
          ) : (
            <Table aria-label="REST API keys">
              <TableHeader>
                <TableRow>
                  <TableHead>Label</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.apiKeys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="font-medium text-foreground">{k.name}</TableCell>
                    <TableCell>
                      <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground">
                        {k.maskedKey}
                      </code>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatEventDateTimeFull(k.createdAt, timeZone)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {k.lastUsedAt ? formatEventDateTimeFull(k.lastUsedAt, timeZone) : 'Never'}
                    </TableCell>
                    <TableCell>
                      <StatusPill tone={k.revoked ? 'danger' : 'success'}>
                        {k.revoked ? 'Revoked' : 'Active'}
                      </StatusPill>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Copy masked key for ${k.name}`}
                          onClick={() => void copyText(k.maskedKey, 'Copied masked key')}
                        >
                          <Copy />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={k.revoked}
                          className="text-destructive hover:text-destructive"
                          onClick={() => setKeyToRevoke(k)}
                          aria-label={`Revoke ${k.name}`}
                        >
                          <Trash2 data-icon="inline-start" />
                          Revoke
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        {/* Webhooks */}
        <Panel
          title={
            <span className="flex items-center gap-2">
              <WebhookIcon className="size-4 text-primary" aria-hidden="true" />
              Webhooks
            </span>
          }
          description="Receive a simulated POST when sessions or reservations change."
          actions={
            <Button size="sm" onClick={() => setWebhookDialogOpen(true)}>
              <Plus data-icon="inline-start" />
              Add webhook
            </Button>
          }
          bodyClassName="p-0"
        >
          {data.webhooks.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<WebhookIcon />}
                title="No webhooks configured yet"
                description="Add an endpoint to be notified when sessions change or seats are reserved."
              />
            </div>
          ) : (
            <ul className="divide-y divide-border/80">
              {data.webhooks.map((wh) => (
                <li key={wh.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-[0.8125rem] font-medium break-all text-foreground">
                        {wh.url}
                      </code>
                      <StatusPill tone={wh.active ? 'success' : 'neutral'}>
                        {wh.active ? 'Active' : 'Paused'}
                      </StatusPill>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {wh.events.map((ev) => (
                        <span
                          key={ev}
                          className="rounded-full bg-[#EEF0F4] px-2.5 py-0.5 font-mono text-[0.6875rem] text-[#374151]"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {wh.lastDeliveryAt
                        ? `Last delivery ${formatEventDateTimeFull(wh.lastDeliveryAt, timeZone)}`
                        : 'No deliveries yet'}
                    </p>
                  </div>
                  <Switch
                    checked={wh.active}
                    aria-label={`Toggle webhook ${wh.url}`}
                    onCheckedChange={(active) =>
                      toggleWebhook.mutate(
                        { webhookId: wh.id, active },
                        { onError: (err) => toast.error(err.message) },
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* HubSpot property mapping */}
      <Sheet
        open={mappingFor !== null}
        onOpenChange={(open) => {
          if (!open) setMappingFor(null)
        }}
      >
        <SheetContent className="sm:max-w-md">
          <SheetHeader className="border-b border-border/80">
            <SheetTitle>Custom property mapping</SheetTitle>
            <SheetDescription>
              Choose which {mappingIntegration?.name ?? 'HubSpot'} property receives each EventFlow
              field. Simulated: nothing leaves this browser.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-4 overflow-y-auto px-4">
            {mappingDraft.map((m, idx) => (
              <div key={m.source} className="space-y-1.5">
                <Label
                  htmlFor={`map-${idx}`}
                  className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                >
                  EventFlow field
                </Label>
                <code className="block rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs break-all text-foreground">
                  {m.source}
                </code>
                <Input
                  id={`map-${idx}`}
                  aria-label={`HubSpot property for ${m.source}`}
                  className="font-mono text-xs"
                  value={m.target}
                  onChange={(e) =>
                    setMappingDraft((rows) =>
                      rows.map((row, i) => (i === idx ? { ...row, target: e.target.value } : row)),
                    )
                  }
                />
              </div>
            ))}
          </div>
          <SheetFooter className="border-t border-border/80">
            <Button
              disabled={
                updateIntegration.isPending ||
                !mappingIntegration ||
                mappingDraft.some((row) => !row.target.trim())
              }
              onClick={() => {
                if (!mappingIntegration) return
                updateIntegration.mutate(
                  { integrationId: mappingIntegration.id, patch: { propertyMappings: mappingDraft } },
                  {
                    onSuccess: () => {
                      setMappingFor(null)
                      toast.success('HubSpot field mapping saved')
                    },
                    onError: (err) => toast.error(err.message),
                  },
                )
              }}
            >
              Save mapping
            </Button>
            <Button variant="outline" onClick={() => setMappingFor(null)}>
              Cancel
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Disconnect confirmation */}
      <Dialog open={toDisconnect !== null} onOpenChange={(open) => !open && setToDisconnect(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect {toDisconnect?.name}?</DialogTitle>
            <DialogDescription>
              Syncing stops immediately for every event on this account. You can reconnect at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDisconnect(null)}>
              Keep connected
            </Button>
            <Button
              variant="destructive"
              disabled={updateIntegration.isPending}
              onClick={() => toDisconnect && setConnected(toDisconnect, false)}
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create API key */}
      <Dialog open={keyDialogOpen} onOpenChange={(open) => !open && closeKeyDialog()}>
        <DialogContent>
          {revealedKey ? (
            <>
              <DialogHeader>
                <DialogTitle>Your new demo key</DialogTitle>
                <DialogDescription>
                  Copy it now. For your security the full key is only shown once.
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-accent px-3 py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-muted-foreground">New demo key (copy now)</div>
                  <code className="font-mono text-sm break-all text-accent-foreground">{revealedKey}</code>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void copyText(revealedKey, 'Copied demo key')}
                >
                  <Copy data-icon="inline-start" />
                  Copy
                </Button>
              </div>
              <DialogFooter>
                <Button onClick={closeKeyDialog}>Done</Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={handleCreateKey} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Create REST API key</DialogTitle>
                <DialogDescription>
                  Name the key after the system that will use it so you can revoke it later.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="key-name">Key label</Label>
                <Input
                  id="key-name"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Key label (e.g. Warehouse ETL sync)"
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeKeyDialog}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createApiKey.isPending || !newKeyName.trim()}>
                  Create key
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Revoke API key */}
      <Dialog open={keyToRevoke !== null} onOpenChange={(open) => !open && setKeyToRevoke(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke “{keyToRevoke?.name}”?</DialogTitle>
            <DialogDescription>
              Anything still using this key will start receiving authentication errors. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKeyToRevoke(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={revokeApiKey.isPending}
              onClick={() => {
                if (!keyToRevoke) return
                revokeApiKey.mutate(keyToRevoke.id, {
                  onSuccess: () => {
                    toast.success(`Revoked API key "${keyToRevoke.name}"`)
                    setKeyToRevoke(null)
                  },
                  onError: (err) => toast.error(err.message),
                })
              }}
            >
              <ShieldCheck data-icon="inline-start" />
              Revoke key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add webhook */}
      <Dialog open={webhookDialogOpen} onOpenChange={setWebhookDialogOpen}>
        <DialogContent>
          <form onSubmit={handleCreateWebhook} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add webhook endpoint</DialogTitle>
              <DialogDescription>
                EventFlow will send a simulated POST to this URL for the events you pick.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="webhook-url">Endpoint URL</Label>
              <Input
                id="webhook-url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://hooks.yourcompany.example.com/eventflow"
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Events</legend>
              {WEBHOOK_EVENT_OPTIONS.map((evName) => (
                <Label key={evName} className="flex cursor-pointer items-center gap-2 font-mono text-xs">
                  <Checkbox
                    checked={webhookEvents.includes(evName)}
                    onCheckedChange={(checked) =>
                      setWebhookEvents((prev) =>
                        checked ? [...prev, evName] : prev.filter((x) => x !== evName),
                      )
                    }
                  />
                  {evName}
                </Label>
              ))}
            </fieldset>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWebhookDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createWebhook.isPending || !webhookUrl.trim() || webhookEvents.length === 0}
              >
                Add webhook
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
