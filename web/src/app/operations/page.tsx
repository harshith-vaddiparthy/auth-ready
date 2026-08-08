import {
  ArrowUpRightIcon,
  CheckCircle2Icon,
  Clock3Icon,
  FileCheck2Icon,
  TrendingUpIcon,
} from "lucide-react"

import { AuthReadyShell } from "@/components/authready-shell"

const metrics = [
  { label: "Packets processed", value: "148", change: "+18%", icon: FileCheck2Icon },
  { label: "Submission ready", value: "84%", change: "+6.2%", icon: CheckCircle2Icon },
  { label: "Median review time", value: "4m 12s", change: "−38s", icon: Clock3Icon },
]

const defects = [
  { label: "Missing clinical history", count: 18, width: 82 },
  { label: "Unreadable signature", count: 12, width: 58 },
  { label: "Insurance mismatch", count: 8, width: 39 },
  { label: "Procedure code conflict", count: 5, width: 24 },
]

export default function OperationsPage() {
  return (
    <AuthReadyShell
      title="Operations"
      description="Monitor authorization readiness and document quality"
      actions={<span className="rounded-full border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Last 7 days</span>}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 max-w-2xl">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><TrendingUpIcon className="size-5" /></div>
          <h2 className="text-2xl font-semibold tracking-tight">A clear view of document operations</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">See whether automation is reducing manual work and which document defects are delaying submissions.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {metrics.map((metric) => (
            <section key={metric.label} className="rounded-2xl border bg-background p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex items-start justify-between"><div className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><metric.icon className="size-4" /></div><span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">{metric.change}<ArrowUpRightIcon className="size-3" /></span></div>
              <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{metric.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{metric.label}</p>
            </section>
          ))}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <section className="rounded-2xl border bg-background p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:p-6">
            <div className="mb-6"><h3 className="text-sm font-semibold">Readiness throughput</h3><p className="mt-1 text-xs text-muted-foreground">Packets reaching submission-ready status each day</p></div>
            <div className="flex h-52 items-end gap-3 border-b border-l px-4 pb-0 pt-5">
              {[46, 59, 53, 71, 67, 84, 78].map((height, index) => (
                <div key={height + index} className="flex flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium text-muted-foreground">{Math.round(height * 0.42)}</span>
                  <div className="w-full max-w-12 rounded-t-md bg-primary/85 transition-opacity hover:opacity-80" style={{ height: `${height}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-7 px-4 text-center text-[10px] text-muted-foreground"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
          </section>

          <section className="rounded-2xl border bg-background p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:p-6">
            <div className="mb-6"><h3 className="text-sm font-semibold">Top document defects</h3><p className="mt-1 text-xs text-muted-foreground">Exceptions requiring manual work</p></div>
            <div className="space-y-5">
              {defects.map((defect) => (
                <div key={defect.label}><div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="font-medium">{defect.label}</span><span className="tabular-nums text-muted-foreground">{defect.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${defect.width}%` }} /></div></div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AuthReadyShell>
  )
}
