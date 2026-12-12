import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Copy, Key, Plug, Plus, Trash2, Webhook } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import {
  useAccountIntegrations,
  useCreateApiKey,
  useCreateWebhook,
  useEventDetail,
  useRevokeApiKey,
  useToggleWebhook,
  useUpdateIntegration,
} from '@/api/hooks'

const WEBHOOK_EVENT_OPTIONS = [
  'session.changed',
  'reservation.created',
  'reservation.cancelled',
] as const

export function OrganizerIntegrationsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const eventQuery = useEventDetail(eventId)
  const eventData = eventQuery.data
  const accountId = eventData?.account.id

  const { data, isLoading, isError, error, refetch } = useAccountIntegrations(accountId)
  const updateIntegration = useUpdateIntegration(accountId ?? '')
  const createApiKey = useCreateApiKey(accountId ?? '')
  const revokeApiKey = useRevokeApiKey(accountId ?? '')
  const createWebhook = useCreateWebhook(accountId ?? '')
  const toggleWebhook = useToggleWebhook(accountId ?? '')

  const [newKeyName, setNewKeyName] = useState('')
  const [revealedKey, setRevealedKey] = useState<string | null>(null)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookEvents, setWebhookEvents] = useState<
    ('session.changed' | 'reservation.created' | 'reservation.cancelled')[]
  >(['session.changed'])
  const [mappingDraft, setMappingDraft] = useState<{ source: string; target: string }[] | null>(null)

  if (eventQuery.isError) return <ErrorState message={eventQuery.error.message} onRetry={() => void eventQuery.refetch()} />
  if (isLoading || eventQuery.isLoading || !eventData) return <LoadingState rows={6} label="Loading integrations" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKeyName.trim()) return
    createApiKey.mutate(newKeyName, {
      onSuccess: (created) => { setRevealedKey(created.plaintextOnce); setNewKeyName(''); toast.success('Created demo REST API key') },
      onError: (error) => toast.error(error.message),
    })
  }

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!webhookUrl.trim() || webhookEvents.length === 0) return
    createWebhook.mutate({ url: webhookUrl, events: webhookEvents }, {
      onSuccess: () => { setWebhookUrl(''); toast.success('Added webhook endpoint') },
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Integrations</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Connect CRM, webinar, and payment providers (all connections in this prototype are simulated), manage REST API keys, and configure webhooks.
        </p>
      </div>

      {/* Connected Apps */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900 flex items-center gap-2">
          <Plug className="h-4 w-4 text-[#2563EB]" />
          Connected apps
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {data.integrations.map((intg) => (
            <Card key={intg.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {intg.name}
                      {intg.modeLabel && (
                        <Badge variant="outline" className="text-[11px] border-amber-300 bg-amber-50 text-amber-900">
                          {intg.modeLabel}
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">{intg.description}</CardDescription>
                  </div>
                  <Switch
                    aria-label={`Toggle ${intg.name}`}
                    checked={intg.connected}
                    onCheckedChange={(connected) => {
                      updateIntegration.mutate({
                        integrationId: intg.id,
                        patch: { connected },
                      }, {
                        onSuccess: () => toast.success(`${intg.name} ${connected ? 'connected' : 'disconnected'}`),
                        onError: (error) => toast.error(error.message),
                      })
                    }}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-1">
                <div className="text-xs text-neutral-500">
                  Status:{' '}
                  <strong className={intg.connected ? 'text-emerald-700' : 'text-neutral-600'}>
                    {intg.connected ? 'Connected' : 'Not connected'}
                  </strong>
                </div>

                {/* HubSpot custom property mapping */}
                {intg.provider === 'hubspot' && intg.propertyMappings && (
                  <div className="mt-2 rounded-md border border-neutral-200 bg-neutral-50 p-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                      Custom property mapping
                    </div>
                    {(mappingDraft ?? intg.propertyMappings).map((m, idx) => (
                      <div key={m.source} className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className="break-all text-neutral-700">{m.source}</span>
                        {mappingDraft ? <Input aria-label={`HubSpot property for ${m.source}`} className="w-44" value={m.target}
                          onChange={(e) => setMappingDraft(mappingDraft.map((row, i) => i === idx ? { ...row, target: e.target.value } : row))} />
                          : <span className="break-all text-[#1D4ED8]">{m.target}</span>}
                      </div>
                    ))}
                    {mappingDraft ? (
                      <div className="flex gap-2">
                        <Button size="xs" variant="outline" onClick={() => setMappingDraft(null)}>Cancel</Button>
                        <Button size="xs" disabled={updateIntegration.isPending || mappingDraft.some((row) => !row.target.trim())} onClick={() =>
                          updateIntegration.mutate({ integrationId: intg.id, patch: { propertyMappings: mappingDraft } }, {
                            onSuccess: () => { setMappingDraft(null); toast.success('HubSpot field mapping saved') },
                            onError: (error) => toast.error(error.message),
                          })
                        }>Save mapping</Button>
                      </div>
                    ) : <Button size="xs" variant="outline" onClick={() => setMappingDraft(intg.propertyMappings ?? [])}>Edit mapping</Button>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* REST API Keys */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900 flex items-center gap-2">
          <Key className="h-4 w-4 text-[#2563EB]" />
          REST API keys
        </h2>
        <Card>
          <CardContent className="p-4 space-y-4">
            <form onSubmit={handleCreateKey} className="flex flex-wrap gap-2">
              <Input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key label (e.g. Warehouse ETL sync)"
                className="max-w-xs"
              />
              <Button type="submit" size="sm" disabled={createApiKey.isPending}>
                <Plus className="h-4 w-4 mr-1" />
                Create key
              </Button>
            </form>

            {revealedKey && (
              <div className="flex items-center justify-between gap-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-blue-950">New demo key (copy now): </span>
                  <code className="font-mono text-[#1D4ED8]">{revealedKey}</code>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(revealedKey)
                      toast.success('Copied demo key')
                    } catch {
                      toast.info(revealedKey)
                    }
                  }}
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
            )}

            <div className="divide-y rounded-md border border-neutral-200">
              {data.apiKeys.map((k) => (
                <div key={k.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                  <div>
                    <div className="font-medium text-neutral-900 flex items-center gap-2">
                      {k.name}
                      {k.revoked && <Badge variant="secondary">Revoked</Badge>}
                    </div>
                    <div className="font-mono text-xs text-neutral-500 mt-0.5">{k.maskedKey}</div>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={k.revoked}
                    className="text-red-700 border-red-200 hover:bg-red-50"
                    onClick={() => {
                      revokeApiKey.mutate(k.id, {
                        onSuccess: () => toast.success(`Revoked API key "${k.name}"`),
                        onError: (error) => toast.error(error.message),
                      })
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Webhooks */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900 flex items-center gap-2">
          <Webhook className="h-4 w-4 text-[#2563EB]" />
          Webhooks
        </h2>
        <Card>
          <CardContent className="p-4 space-y-4">
            <form onSubmit={handleCreateWebhook} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Input
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.yourcompany.example.com/eventflow"
                  className="min-w-0 flex-1"
                />
                <Button type="submit" size="sm" disabled={createWebhook.isPending}>
                  Add webhook
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {WEBHOOK_EVENT_OPTIONS.map((evName) => (
                  <Label key={evName} className="flex items-center gap-2 text-xs font-mono cursor-pointer">
                    <Checkbox
                      checked={webhookEvents.includes(evName)}
                      onCheckedChange={(checked) => {
                        setWebhookEvents((prev) =>
                          checked ? [...prev, evName] : prev.filter((x) => x !== evName),
                        )
                      }}
                    />
                    {evName}
                  </Label>
                ))}
              </div>
            </form>

            <div className="divide-y rounded-md border border-neutral-200">
              {data.webhooks.length === 0 ? (
                <div className="p-4 text-xs text-neutral-500">No webhooks configured yet.</div>
              ) : (
                data.webhooks.map((wh) => (
                  <div key={wh.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <div className="space-y-1">
                      <div className="font-mono text-xs font-medium text-neutral-900">{wh.url}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {wh.events.map((ev) => (
                          <Badge key={ev} variant="secondary" className="font-mono text-[10px]">
                            {ev}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Switch
                      checked={wh.active}
                      aria-label={`Toggle webhook ${wh.url}`}
                      onCheckedChange={(active) =>
                        toggleWebhook.mutate({ webhookId: wh.id, active }, { onError: (error) => toast.error(error.message) })
                      }
                    />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
