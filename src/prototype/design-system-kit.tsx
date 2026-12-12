import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ToolkitCard } from './ToolkitLayout'

/** Dark code panel with a copy button. Violet chrome only; specimens never use it. */
export function CodeBlock({ code, label = 'Usage' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    void navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => undefined)
  }

  return (
    <div className="bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <span className="text-[0.6875rem] font-semibold tracking-wide text-violet-300 uppercase">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="scrollbar-thin overflow-x-auto px-4 py-3 font-mono text-[0.78rem] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

/**
 * One gallery section: violet title block, a product-canvas preview area (so specimens
 * render exactly as they do in EventFlow), and a copy-paste usage snippet.
 */
export function Specimen({
  id,
  title,
  description,
  code,
  children,
  bodyClassName,
}: {
  id: string
  title: string
  description: ReactNode
  code: string
  children: ReactNode
  bodyClassName?: string
}) {
  return (
    <ToolkitCard>
      <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-[calc(var(--proto-offset,0px)+1rem)]">
        <div className="px-5 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold text-violet-950">
            {title}
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{description}</p>
        </div>
        <div className={cn('space-y-6 border-y border-violet-100 bg-background p-5', bodyClassName)}>{children}</div>
        <CodeBlock code={code} />
      </section>
    </ToolkitCard>
  )
}

/** Small uppercase label that groups specimens inside one section. */
export function Subhead({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{children}</h3>
  )
}
