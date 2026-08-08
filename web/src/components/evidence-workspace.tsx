import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  Columns3Icon,
  FileSearchIcon,
  FileTextIcon,
  GaugeIcon,
  ScanTextIcon,
  Table2Icon,
  TimerIcon,
} from "lucide-react"

import type { FieldGroup, ProcessResult } from "@/lib/document-types"

const groupOrder: FieldGroup[] = ["Patient", "Coverage", "Provider", "Clinical", "Authorization"]

const pdfTypeLabels: Record<ProcessResult["pdfType"], string> = {
  TextBased: "Text PDF",
  Mixed: "Mixed PDF",
  Scanned: "Scanned PDF",
  ImageBased: "Image PDF",
}

function pageList(pages: number[]) {
  return pages.length ? pages.map((page) => page + 1).join(", ") : "None"
}

export function EvidenceWorkspace({ result }: { result: ProcessResult }) {
  const detectedFields = result.fields.filter((field) => field.confidence > 0).length

  const metrics = [
    { label: "Pages", value: result.pageCount.toString(), detail: `${result.textCharacters.toLocaleString()} characters`, icon: FileTextIcon },
    { label: "Classification", value: pdfTypeLabels[result.pdfType], detail: `${Math.round(result.classificationConfidence * 100)}% classifier confidence`, icon: FileSearchIcon },
    { label: "Evidence", value: `${detectedFields}/${result.fields.length}`, detail: "fields detected", icon: CheckCircle2Icon },
    { label: "Processing", value: `${result.processingTimeMs} ms`, detail: "local PDF inspection", icon: TimerIcon },
    { label: "Tables", value: result.pagesWithTables.length.toString(), detail: `pages ${pageList(result.pagesWithTables)}`, icon: Table2Icon },
    { label: "Columns", value: result.pagesWithColumns.length.toString(), detail: `pages ${pageList(result.pagesWithColumns)}`, icon: Columns3Icon },
  ]

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="border-b p-5 lg:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold tracking-tight">{result.title || result.fileName}</h2>
              {result.documentId.startsWith("DEMO") ? <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/10">LIVE SAMPLE</span> : null}
              <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] font-semibold text-primary ring-1 ring-inset ring-primary/15">{pdfTypeLabels[result.pdfType]}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{result.fileName} · {result.documentId} · Firecrawl PDF Inspector</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${result.status === "ready" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/15" : "bg-amber-50 text-amber-700 ring-amber-600/15"}`}>{result.status === "ready" ? "Ready" : "Review needed"}</span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">{result.confidence}% evidence confidence</span>
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-foreground/75">{result.summary}</p>
      </div>

      <div className="grid grid-cols-2 border-b sm:grid-cols-3">
        {metrics.map((metric) => (
          <div key={metric.label} className="border-r border-b p-4 last:border-r-0 sm:[&:nth-child(3n)]:border-r-0 sm:[&:nth-last-child(-n+3)]:border-b-0">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"><metric.icon className="size-3.5 text-primary" />{metric.label}</div>
            <p className="mt-2 text-lg font-semibold tracking-tight">{metric.value}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{metric.detail}</p>
          </div>
        ))}
      </div>

      <div className="p-5 lg:p-6">
        <div className="mb-7">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold">Document intelligence</h3>
            <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-muted-foreground">
              <span>{result.isComplexLayout ? "Complex layout" : "Standard layout"}</span>
              <span>·</span>
              <span>{result.hasEncodingIssues ? "Encoding review needed" : "Encoding healthy"}</span>
              <span>·</span>
              <span>OCR pages: {pageList(result.pagesNeedingOcr)}</span>
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${result.confidence}%` }} /></div>
        </div>

        <div className="space-y-7">
          {groupOrder.map((group) => {
            const fields = result.fields.filter((field) => field.group === group)
            return (
              <section key={group}>
                <div className="mb-3 flex items-center justify-between border-b pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{group}</h3>
                  <span className="text-[11px] text-muted-foreground">{fields.filter((field) => field.confidence > 0).length}/{fields.length} detected</span>
                </div>
                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {fields.map((field) => (
                    <div key={field.label} className="min-w-0">
                      <div className="mb-1 flex items-center justify-between gap-3"><span className="text-[11px] font-medium text-muted-foreground">{field.label}</span><span className={`text-[10px] font-semibold ${field.confidence ? "text-emerald-600" : "text-amber-600"}`}>{field.confidence ? `${field.confidence}%` : "Missing"}</span></div>
                      <p className={`break-words text-sm font-medium leading-5 ${field.confidence ? "text-foreground" : "italic text-muted-foreground"}`}>{field.value}</p>
                      {field.sourcePage !== null ? <p className="mt-1 text-[10px] text-muted-foreground">Source: page {field.sourcePage + 1}</p> : null}
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>

        <section className={`mt-8 rounded-xl border p-4 ${result.warnings.length ? "border-amber-200 bg-amber-50/60" : "border-emerald-200 bg-emerald-50/60"}`}>
          <div className="flex items-start gap-3">
            {result.warnings.length ? <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-amber-600" /> : <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
            <div className="min-w-0">
              <p className="text-xs font-semibold">{result.warnings.length ? `${result.warnings.length} checks need attention` : "All evidence checks passed"}</p>
              <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">{result.warnings.map((warning) => <p key={warning} className="text-xs leading-5 text-muted-foreground">• {warning}</p>)}</div>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Page-by-page extraction</h3><span className="text-[11px] text-muted-foreground">{result.pages.length} pages inspected</span></div>
          <div className="divide-y overflow-hidden rounded-xl border">
            {result.pages.map((page) => (
              <details key={page.page} className="group bg-background open:bg-muted/10">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-medium">
                  <span className="flex items-center gap-2"><FileTextIcon className="size-4 text-muted-foreground" />Page {page.page + 1}</span>
                  <span className={`flex items-center gap-1.5 text-[11px] ${page.needsOcr ? "text-amber-700" : "text-emerald-700"}`}>{page.needsOcr ? <><ScanTextIcon className="size-3" />OCR required</> : <><CheckCircle2Icon className="size-3" />Native text</>}</span>
                </summary>
                <div className="border-t px-4 py-4"><pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-5 text-foreground/75">{page.markdown || "No reliable native text was extracted from this page."}</pre>{page.ocrReason ? <p className="mt-2 text-xs text-amber-700">Reason: {page.ocrReason.replaceAll("_", " ")}</p> : null}</div>
              </details>
            ))}
          </div>
        </section>

        <details className="mt-5 overflow-hidden rounded-xl border bg-muted/10">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium"><span className="flex items-center gap-2"><GaugeIcon className="size-4 text-primary" />Full extracted Markdown</span><span className="text-[11px] text-muted-foreground">{result.textCharacters.toLocaleString()} characters</span></summary>
          <div className="border-t p-4"><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-5 text-foreground/75">{result.markdown || "No machine-readable Markdown was extracted."}</pre></div>
        </details>
      </div>
    </section>
  )
}
