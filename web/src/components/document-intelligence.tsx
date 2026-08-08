"use client"

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleDashedIcon,
  Clock3Icon,
  FileTextIcon,
  LoaderCircleIcon,
  ScanTextIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UploadCloudIcon,
} from "lucide-react"
import { useRef, useState } from "react"

import { authorizationPackets, getQueueSummary, type PacketStatus } from "@/lib/authready-data"
import {
  normalizeDocumentClassification,
  type DocumentPdfType,
} from "@/lib/document-classification"

type ExtractedField = {
  label: string
  value: string
  confidence: number
}

type ProcessResult = {
  documentId: string
  fileName: string
  pages: number
  engine: "firecrawl-pdf-inspector"
  pdfType: DocumentPdfType
  classificationConfidence: number
  pagesNeedingOcr: number[]
  status: "ready" | "review"
  confidence: number
  summary: string
  fields: ExtractedField[]
  warnings: string[]
  textCharacters: number
}

const sampleResult: ProcessResult = {
  documentId: "DEMO-1048",
  fileName: "maya-s_referral-packet.pdf",
  pages: 4,
  engine: "firecrawl-pdf-inspector",
  pdfType: "TextBased",
  classificationConfidence: 0.98,
  pagesNeedingOcr: [],
  status: "review",
  confidence: 84,
  summary: "Lumbar spine MRI referral with clinical notes and insurance evidence.",
  fields: [
    { label: "Patient", value: "Maya Srinivasan", confidence: 98 },
    { label: "Date of birth", value: "April 14, 1987", confidence: 97 },
    { label: "Member ID", value: "NC-4829017", confidence: 95 },
    { label: "Requested service", value: "MRI lumbar spine", confidence: 93 },
    { label: "Ordering provider", value: "Dr. Evelyn Chen", confidence: 89 },
    { label: "Diagnosis", value: "M54.16 · Lumbar radiculopathy", confidence: 91 },
  ],
  warnings: [
    "Conservative treatment duration is not documented",
    "Provider signature requires visual confirmation",
  ],
  textCharacters: 3842,
}

const pdfTypeLabels: Record<ProcessResult["pdfType"], string> = {
  TextBased: "Text PDF",
  Mixed: "Mixed PDF",
  Scanned: "Scanned PDF",
  ImageBased: "Image PDF",
}

const statusStyles: Record<PacketStatus, { label: string; className: string; rail: string }> = {
  ready: { label: "Ready", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", rail: "bg-emerald-500" },
  review: { label: "Needs review", className: "bg-amber-50 text-amber-700 ring-amber-600/15", rail: "bg-amber-500" },
  incomplete: { label: "Incomplete", className: "bg-rose-50 text-rose-700 ring-rose-600/15", rail: "bg-rose-500" },
  processing: { label: "Processing", className: "bg-sky-50 text-sky-700 ring-sky-600/15", rail: "bg-sky-500" },
}

export function DocumentIntelligence() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<ProcessResult>(sampleResult)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const summary = getQueueSummary(authorizationPackets)
  const classification = normalizeDocumentClassification(result)

  async function processFile(file?: File) {
    if (!file) return
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please choose a PDF document.")
      return
    }

    setError("")
    setProcessing(true)

    try {
      const formData = new FormData()
      formData.append("file", file)
      const response = await fetch("/api/documents/process", { method: "POST", body: formData })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || "The document could not be processed.")
      setResult(payload)
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "The document could not be processed.")
    } finally {
      setProcessing(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="mx-auto flex max-w-[1480px] flex-col gap-6">
      <section className="overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="grid lg:grid-cols-[0.78fr_1.22fr]">
          <div className="border-b p-5 lg:border-r lg:border-b-0 lg:p-7">
            <div className="mb-6">
              <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ScanTextIcon className="size-5" />
              </div>
              <h2 className="text-xl font-semibold tracking-tight">Healthcare Document Intelligence</h2>
              <p className="mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
                Turn referral packets into structured, reviewable authorization evidence.
              </p>
            </div>

            <div
              className={`group relative flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors ${isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/25 hover:border-primary/50 hover:bg-primary/[0.025]"}`}
              onDragEnter={(event) => { event.preventDefault(); setIsDragging(true) }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setIsDragging(false)
                void processFile(event.dataTransfer.files[0])
              }}
            >
              <input
                ref={inputRef}
                id="healthcare-pdf"
                className="sr-only"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => void processFile(event.target.files?.[0])}
              />
              <div className="mb-4 flex size-12 items-center justify-center rounded-full border bg-background text-primary shadow-sm">
                {processing ? <LoaderCircleIcon className="size-5 animate-spin" /> : <UploadCloudIcon className="size-5" />}
              </div>
              <p className="text-sm font-semibold">{processing ? "Reading the document…" : "Drop a healthcare PDF here"}</p>
              <p className="mt-1 text-xs text-muted-foreground">Referral, physician order, clinical notes, or payer form · up to 15 MB</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={processing}
                className="mt-5 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {processing ? "Processing…" : "Choose PDF"}
              </button>
            </div>
            {error ? <p className="mt-3 flex items-center gap-2 text-xs text-destructive"><AlertTriangleIcon className="size-3.5" />{error}</p> : null}

            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                ["1", "Extract", "Text + layout"],
                ["2", "Understand", "Clinical fields"],
                ["3", "Validate", "Human review"],
              ].map(([step, title, detail]) => (
                <div key={step} className="rounded-lg border bg-background p-3">
                  <span className="text-[10px] font-bold text-primary">{step}</span>
                  <p className="mt-1 text-xs font-semibold">{title}</p>
                  <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 bg-[#fbfbfa] p-5 lg:p-7">
            <div className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-start">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                  <FileTextIcon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold">{result.fileName}</h3>
                    {result.documentId.startsWith("DEMO") ? (
                      <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/10">LIVE SAMPLE</span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{result.pages} pages · {result.textCharacters.toLocaleString()} text characters</span>
                    <span className="rounded-full bg-primary/8 px-2 py-0.5 font-semibold text-primary ring-1 ring-inset ring-primary/15">
                      {pdfTypeLabels[classification.pdfType]}
                    </span>
                    <span className="hidden sm:inline">Firecrawl PDF Inspector</span>
                  </div>
                  {classification.pagesNeedingOcr.length > 0 ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                      <ScanTextIcon className="size-3.5" />
                      OCR required on {classification.pagesNeedingOcr.length === 1 ? "page" : "pages"} {classification.pagesNeedingOcr.map((page) => page + 1).join(", ")}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${result.status === "ready" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/15" : "bg-amber-50 text-amber-700 ring-amber-600/15"}`}>
                  {result.status === "ready" ? "Ready" : "Review needed"}
                </span>
                <span className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-foreground ring-1 ring-inset ring-border">{result.confidence}% confidence</span>
              </div>
            </div>

            <div className="py-5">
              <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <SparklesIcon className="size-3.5 text-primary" /> Extracted evidence
              </div>
              <p className="mb-5 text-sm leading-6 text-foreground/80">{result.summary}</p>
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {result.fields.map((field) => (
                  <div key={field.label} className="min-w-0 border-b border-border/70 pb-3">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-[11px] font-medium text-muted-foreground">{field.label}</span>
                      <span className={`text-[10px] font-semibold ${field.confidence < 80 ? "text-amber-600" : "text-emerald-600"}`}>{field.confidence}%</span>
                    </div>
                    <p className="truncate text-sm font-medium">{field.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-xl border p-4 ${result.warnings.length ? "border-amber-200 bg-amber-50/60" : "border-emerald-200 bg-emerald-50/60"}`}>
              <div className="flex items-start gap-3">
                {result.warnings.length ? <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-amber-600" /> : <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
                <div>
                  <p className="text-xs font-semibold">{result.warnings.length ? `${result.warnings.length} evidence checks need attention` : "All required evidence checks passed"}</p>
                  {result.warnings.map((warning) => <p key={warning} className="mt-1.5 text-xs leading-5 text-muted-foreground">• {warning}</p>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col justify-between gap-4 border-b px-5 py-5 sm:flex-row sm:items-center lg:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Authorization queue</h2>
            <p className="mt-1 text-xs text-muted-foreground">{summary.total} active packets · {summary.needsReview + summary.incomplete} require attention</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle2Icon className="size-3.5 text-emerald-500" />{summary.ready} ready</span>
            <span className="flex items-center gap-1.5"><Clock3Icon className="size-3.5 text-amber-500" />{summary.needsReview} review</span>
            <span className="flex items-center gap-1.5"><CircleDashedIcon className="size-3.5 text-sky-500" />{summary.processing} processing</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[minmax(260px,1.6fr)_1fr_1fr_110px_28px] gap-4 border-b bg-muted/20 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">
              <span>Patient & service</span><span>Payer</span><span>Readiness</span><span>Status</span><span />
            </div>
            {authorizationPackets.map((packet) => {
              const style = statusStyles[packet.status]
              return (
                <div key={packet.id} className="group relative grid grid-cols-[minmax(260px,1.6fr)_1fr_1fr_110px_28px] items-center gap-4 border-b px-6 py-4 last:border-b-0 hover:bg-muted/20">
                  <div className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${style.rail}`} />
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">{packet.initials}</div>
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{packet.patient}</p><p className="truncate text-xs text-muted-foreground">{packet.id} · {packet.service}</p></div>
                  </div>
                  <div><p className="text-sm font-medium">{packet.payer}</p><p className="text-xs text-muted-foreground">Due {packet.due}</p></div>
                  <div className="flex items-center gap-3"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${style.rail}`} style={{ width: `${packet.readiness}%` }} /></div><span className="text-xs font-semibold tabular-nums">{packet.readiness}%</span></div>
                  <span className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${style.className}`}>{style.label}</span>
                  <ChevronRightIcon className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
