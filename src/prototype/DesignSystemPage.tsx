import { useEffect, useState } from 'react'
import { Palette } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ToolkitHeader, ToolkitPage } from './ToolkitLayout'
import {
  ButtonsSpecimen,
  ChipsSpecimen,
  ColorsSpecimen,
  FormsSpecimen,
  TabsSpecimen,
  TypographySpecimen,
} from './design-system-foundations'
import {
  AvatarsSpecimen,
  BadgesSpecimen,
  DescriptionListSpecimen,
  MenusSpecimen,
  MetersSpecimen,
  MorePrimitivesSpecimen,
  OverlaysSpecimen,
  PageHeaderSpecimen,
  PanelSpecimen,
  StatCardsSpecimen,
  StatesSpecimen,
  TableSpecimen,
  TracksSpecimen,
} from './design-system-specimens'

const SECTIONS = [
  { id: 'colors', label: 'Colour tokens' },
  { id: 'typography', label: 'Typography' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'forms', label: 'Form controls' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'chips', label: 'ToggleGroup chips' },
  { id: 'badges', label: 'Badge & StatusPill' },
  { id: 'tracks', label: 'Track palette' },
  { id: 'stat-cards', label: 'StatCard' },
  { id: 'meters', label: 'MeterBar' },
  { id: 'panel', label: 'Panel' },
  { id: 'page-header', label: 'PageHeader' },
  { id: 'table', label: 'Table in card' },
  { id: 'description-list', label: 'DescriptionList' },
  { id: 'avatars', label: 'InitialsAvatar' },
  { id: 'states', label: 'Loading / Empty / Error' },
  { id: 'overlays', label: 'Sheet & Dialog' },
  { id: 'menus', label: 'Tooltip & Dropdown' },
  { id: 'more', label: 'More primitives' },
] as const

function jumpTo(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function SectionIndex({ activeId }: { activeId: string }) {
  return (
    <nav aria-label="Design system sections">
      <p className="mb-2 hidden px-2 text-xs font-semibold tracking-wide text-violet-700 uppercase lg:block">
        On this page
      </p>
      <ul className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
        {SECTIONS.map((s) => (
          <li key={s.id} className="shrink-0">
            <button
              type="button"
              onClick={() => jumpTo(s.id)}
              aria-current={activeId === s.id ? 'true' : undefined}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none lg:block lg:w-full lg:rounded-lg lg:border-transparent lg:px-2.5 lg:py-1.5 lg:text-left',
                activeId === s.id
                  ? 'border-violet-300 bg-violet-100 text-violet-900'
                  : 'border-violet-100 bg-white text-slate-600 hover:bg-violet-50 hover:text-violet-900 lg:bg-transparent',
              )}
            >
              {s.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function DesignSystemPage() {
  const [activeId, setActiveId] = useState<string>(SECTIONS[0].id)

  useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        const first = SECTIONS.find((s) => visible.has(s.id))
        if (first) setActiveId(first.id)
      },
      { rootMargin: '-10% 0px -70% 0px' },
    )
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <ToolkitPage width="max-w-7xl">
      <ToolkitHeader
        icon={<Palette />}
        title="Design system"
        description={
          <>
            A living style guide for the EventFlow product UI. Specimens render exactly as they do in the product; only
            this page frame is violet. Rules live in <code className="font-mono text-[0.8125rem]">docs/DESIGN.md</code>;
            the component reference lives in <code className="font-mono text-[0.8125rem]">docs/COMPONENTS.md</code>.
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--proto-offset,0px)+1.5rem)] lg:self-start">
          <SectionIndex activeId={activeId} />
        </aside>

        <div className="min-w-0 space-y-6">
          <ColorsSpecimen />
          <TypographySpecimen />
          <ButtonsSpecimen />
          <FormsSpecimen />
          <TabsSpecimen />
          <ChipsSpecimen />
          <BadgesSpecimen />
          <TracksSpecimen />
          <StatCardsSpecimen />
          <MetersSpecimen />
          <PanelSpecimen />
          <PageHeaderSpecimen />
          <TableSpecimen />
          <DescriptionListSpecimen />
          <AvatarsSpecimen />
          <StatesSpecimen />
          <OverlaysSpecimen />
          <MenusSpecimen />
          <MorePrimitivesSpecimen />
        </div>
      </div>
    </ToolkitPage>
  )
}
