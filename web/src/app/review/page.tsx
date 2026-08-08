import {
  AlertTriangleIcon,
  ArrowRightIcon,
  FileWarningIcon,
  HandIcon,
  ScanLineIcon,
} from "lucide-react"

import { AuthReadyShell } from "@/components/authready-shell"
import { reviewItems } from "@/lib/authready-data"

const icons = [HandIcon, ScanLineIcon, FileWarningIcon]

export default function ReviewPage() {
  return (
    <AuthReadyShell
      title="Review Center"
      description="Resolve low-confidence fields before payer submission"
      actions={<span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/15">3 awaiting review</span>}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 max-w-2xl">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10">
            <AlertTriangleIcon className="size-5" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Human review, only where it matters</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">AuthReady routes handwriting, conflicting data, and incomplete evidence here instead of silently accepting uncertain results.</p>
        </div>

        <section className="overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b bg-muted/20 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.11em] text-muted-foreground sm:grid-cols-[minmax(260px,1.4fr)_1fr_110px_auto] lg:px-6">
            <span>Review item</span><span className="hidden sm:block">Source</span><span className="hidden sm:block">Confidence</span><span />
          </div>
          {reviewItems.map((item, index) => {
            const Icon = icons[index]
            return (
              <article key={item.id} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b px-5 py-5 last:border-0 hover:bg-muted/15 sm:grid-cols-[minmax(260px,1.4fr)_1fr_110px_auto] lg:px-6">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10"><Icon className="size-4" /></div>
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{item.reason}</p><p className="mt-1 truncate text-xs text-muted-foreground">{item.patient} · {item.packetId} · {item.detail}</p></div>
                </div>
                <div className="hidden sm:block"><p className="text-sm font-medium">{item.source}</p><p className="mt-1 text-xs text-muted-foreground">Received {item.age} ago</p></div>
                <div className="hidden sm:block"><p className={`text-sm font-semibold tabular-nums ${item.confidence < 60 ? "text-rose-600" : "text-amber-600"}`}>{item.confidence}%</p><div className="mt-2 h-1.5 w-16 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-500" style={{ width: `${item.confidence}%` }} /></div></div>
                <button type="button" className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-xs font-semibold shadow-sm transition-colors hover:border-primary/40 hover:text-primary">Review <ArrowRightIcon className="size-3.5" /></button>
              </article>
            )
          })}
        </section>

        <div className="mt-5 rounded-xl border border-dashed bg-background/60 p-4 text-center text-xs text-muted-foreground">No additional cases are waiting. New exceptions will appear here automatically.</div>
      </div>
    </AuthReadyShell>
  )
}
