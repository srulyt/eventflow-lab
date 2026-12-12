import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ErrorState, LoadingState } from '@/components/shared/StateViews'
import { useEventDetail, useUpdateEvent } from '@/api/hooks'

const TIMEZONES = [
  'America/Chicago',
  'America/New_York',
  'America/Denver',
  'America/Los_Angeles',
  'UTC',
]

export function OrganizerSettingsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { data, isLoading, isError, error, refetch } = useEventDetail(eventId)
  const updateEvent = useUpdateEvent(eventId ?? '')

  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [venueName, setVenueName] = useState('')
  const [timeZone, setTimeZone] = useState('America/Chicago')
  const [emailSenderName, setEmailSenderName] = useState('')
  const [brandingAccentColor, setBrandingAccentColor] = useState('#2563EB')
  const [brandingLogoText, setBrandingLogoText] = useState('')

  useEffect(() => {
    if (!data?.event) return
    setName(data.event.name)
    setCity(data.event.city)
    setVenueName(data.event.venueName)
    setTimeZone(data.event.timeZone)
    setEmailSenderName(data.event.emailSenderName)
    setBrandingAccentColor(data.event.brandingAccentColor)
    setBrandingLogoText(data.event.brandingLogoText)
  }, [data?.event])

  if (isLoading) return <LoadingState rows={5} label="Loading event settings" />
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    )
  }

  const { account } = data

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateEvent.mutateAsync({
        name,
        city,
        venueName,
        timeZone,
        emailSenderName,
        brandingAccentColor,
        brandingLogoText,
      })
      toast.success('Event settings saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings')
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-950">Settings</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Event details, time zone, email sender, Attendee Portal branding, team members, and plan summary.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Event details & email sender</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="set-name">Event name</Label>
              <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-venue">Venue</Label>
              <Input id="set-venue" value={venueName} onChange={(e) => setVenueName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-city">City</Label>
              <Input id="set-city" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Event time zone</Label>
              <Select value={timeZone} onValueChange={setTimeZone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-sender">Email sender name (per event)</Label>
              <Input
                id="set-sender"
                value={emailSenderName}
                onChange={(e) => setEmailSenderName(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Attendee Portal branding</CardTitle>
            <CardDescription className="text-xs">
              Used in the Attendee Portal event hero banner and printed badges.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-logo">Logo text</Label>
              <Input
                id="set-logo"
                value={brandingLogoText}
                onChange={(e) => setBrandingLogoText(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="set-color">Accent color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="set-color"
                  type="color"
                  value={brandingAccentColor}
                  onChange={(e) => setBrandingAccentColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-neutral-300"
                />
                <Input
                  value={brandingAccentColor}
                  onChange={(e) => setBrandingAccentColor(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div>
          <Button type="submit" disabled={updateEvent.isPending}>
            Save event settings
          </Button>
        </div>
      </form>

      {/* Team Members */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Team members ({account.name})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {account.team.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <div className="font-medium text-neutral-900">{m.name}</div>
                <div className="text-xs text-neutral-500">
                  {m.title} · {m.email}
                </div>
              </div>
              <Badge variant="secondary" className="capitalize">
                {m.role}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Plan and add-ons (read-only) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Plan & add-ons</CardTitle>
          <CardDescription className="text-xs">
            Read-only subscription details for {account.name} (customer since {account.customerSince}).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Current plan</span>
            <Badge className="capitalize">
              {account.plan}{' '}
              {account.plan === 'starter'
                ? '($1,200/yr)'
                : account.plan === 'pro'
                  ? '($6,000/yr)'
                  : '(Custom pricing)'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Session Scan</span>
            <Badge variant={account.hasSessionScan ? 'secondary' : 'outline'}>
              {account.hasSessionScan ? 'Included (Enterprise)' : 'Not included — Enterprise only'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Session Reservations add-on</span>
            <Badge variant={account.hasReservationsAddon ? 'secondary' : 'outline'}>
              {account.hasReservationsAddon
                ? 'Enabled ($12,000/yr)'
                : 'Not enabled — Enterprise add-on'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
