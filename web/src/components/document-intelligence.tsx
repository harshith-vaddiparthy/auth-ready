"use client"

import {
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleDashedIcon,
  Clock3Icon,
  LoaderCircleIcon,
  ScanTextIcon,
  UploadCloudIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { EvidenceWorkspace } from "@/components/evidence-workspace"
import { PdfPreview } from "@/components/pdf-preview"
import { authorizationPackets, getQueueSummary, type PacketStatus } from "@/lib/authready-data"
import type { ProcessResult } from "@/lib/document-types"
import { createPdfPreviewUrl } from "@/lib/pdf-preview-url"

const sampleMarkdown = `# Lumbar Spine MRI Referral

Patient Name: Maya Srinivasan
Date of Birth: 04/14/1987
Sex: Female
Address: 42 Cedar Avenue, Austin, TX 78701
Patient Phone: (512) 555-0187
Payer: NorthCare
Member ID: NC-4829017
Group ID: GRP-8821
Plan: NorthCare Gold PPO
Ordering Provider: Dr. Evelyn Chen
NPI: 1234567890
Facility: Austin Imaging Center
Provider Phone: (512) 555-0199
Requested Service: MRI lumbar spine without contrast
Diagnosis: M54.16 Lumbar radiculopathy
Symptoms: Persistent lower back pain with right leg numbness
Symptom Duration: 8 weeks
Prior Treatment: Six weeks of physical therapy and NSAIDs
Urgency: Routine
Service Date: 08/21/2026`

const sampleFields: ProcessResult["fields"] = [
  ["Patient", "Patient", "Maya Srinivasan", 98, 0], ["Date of birth", "Patient", "04/14/1987", 97, 0], ["Sex", "Patient", "Female", 96, 0], ["Address", "Patient", "42 Cedar Avenue, Austin, TX 78701", 92, 0], ["Patient phone", "Patient", "(512) 555-0187", 93, 0],
  ["Payer", "Coverage", "NorthCare", 98, 1], ["Member ID", "Coverage", "NC-4829017", 97, 1], ["Group ID", "Coverage", "GRP-8821", 94, 1], ["Plan", "Coverage", "NorthCare Gold PPO", 91, 1],
  ["Ordering provider", "Provider", "Dr. Evelyn Chen", 96, 0], ["NPI", "Provider", "1234567890", 99, 0], ["Facility", "Provider", "Austin Imaging Center", 95, 0], ["Provider phone", "Provider", "(512) 555-0199", 93, 0],
  ["Requested service", "Clinical", "MRI lumbar spine without contrast", 96, 0], ["Diagnosis", "Clinical", "M54.16 Lumbar radiculopathy", 94, 0], ["Symptoms / indication", "Clinical", "Persistent lower back pain with right leg numbness", 91, 2], ["Symptom duration", "Clinical", "8 weeks", 89, 2], ["Prior treatment", "Clinical", "Six weeks of physical therapy and NSAIDs", 86, 2],
  ["Urgency", "Authorization", "Routine", 95, 0], ["Service date", "Authorization", "08/21/2026", 92, 0], ["Authorization number", "Authorization", "Not detected", 0, null],
].map(([label, group, value, confidence, sourcePage]) => ({ label, group, value, confidence, sourcePage })) as ProcessResult["fields"]

const sampleResult: ProcessResult = {
  documentId: "DEMO-1048", fileName: "maya-s_referral-packet.pdf", pageCount: 4,
  engine: "firecrawl-pdf-inspector", pdfType: "TextBased", classificationConfidence: 0.98,
  pagesNeedingOcr: [], title: "Lumbar Spine MRI Prior Authorization Packet", processingTimeMs: 38,
  isComplexLayout: true, pagesWithTables: [1], pagesWithColumns: [2], hasEncodingIssues: false,
  markdown: sampleMarkdown, status: "review", confidence: 92,
  summary: "Lumbar spine MRI referral with patient demographics, payer coverage, ordering-provider details, clinical history, and prior conservative treatment.",
  fields: sampleFields,
  warnings: ["Authorization number was not confidently detected", "Provider signature requires visual confirmation"],
  textCharacters: sampleMarkdown.length,
  pages: [
    { page: 0, markdown: sampleMarkdown.split("Payer:")[0].trim(), needsOcr: false, ocrReason: null },
    { page: 1, markdown: "Payer: NorthCare\nMember ID: NC-4829017\nGroup ID: GRP-8821\nPlan: NorthCare Gold PPO", needsOcr: false, ocrReason: null },
    { page: 2, markdown: "Symptoms: Persistent lower back pain with right leg numbness\nSymptom Duration: 8 weeks\nPrior Treatment: Six weeks of physical therapy and NSAIDs", needsOcr: false, ocrReason: null },
    { page: 3, markdown: "Clinical order and provider signature page", needsOcr: false, ocrReason: null },
  ],
}

const statusStyles: Record<PacketStatus, { label: string; className: string; rail: string }> = {
  ready: { label: "Ready", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", rail: "bg-emerald-500" },
  review: { label: "Needs review", className: "bg-amber-50 text-amber-700 ring-amber-600/15", rail: "bg-amber-500" },
  incomplete: { label: "Incomplete", className: "bg-rose-50 text-rose-700 ring-rose-600/15", rail: "bg-rose-500" },
  processing: { label: "Processing", className: "bg-sky-50 text-sky-700 ring-sky-600/15", rail: "bg-sky-500" },
}

export function DocumentIntelligence() {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewRef = useRef<ReturnType<typeof createPdfPreviewUrl> | null>(null)
  const [result, setResult] = useState<ProcessResult>(sampleResult)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const summary = getQueueSummary(authorizationPackets)

  useEffect(() => () => previewRef.current?.dispose(), [])

  async function processFile(file?: File) {
    if (!file) return
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please choose a PDF document.")
      return
    }

    const candidate = createPdfPreviewUrl(file)
    setError("")
    setProcessing(true)

    try {
      const formData = new FormData()
      formData.append("file", file)
      const response = await fetch("/api/documents/process", { method: "POST", body: formData })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || "The document could not be processed.")
      previewRef.current?.dispose()
      previewRef.current = candidate
      setPreviewUrl(candidate.url)
      setResult(payload)
    } catch (caughtError) {
      candidate.dispose()
      setError(caughtError instanceof Error ? caughtError.message : "The document could not be processed.")
    } finally {
      setProcessing(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="mx-auto flex max-w-[1560px] flex-col gap-6">
      <section
        className={`flex flex-col gap-4 rounded-2xl border bg-background p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors sm:flex-row sm:items-center sm:justify-between ${isDragging ? "border-primary bg-primary/[0.025]" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true) }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => { event.preventDefault(); setIsDragging(false); void processFile(event.dataTransfer.files[0]) }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ScanTextIcon className="size-5" /></div>
          <div className="min-w-0"><h2 className="text-sm font-semibold">Healthcare Document Intelligence</h2><p className="mt-0.5 truncate text-xs text-muted-foreground">Drop a PDF anywhere in this bar, or choose a new document · maximum 15 MB</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {error ? <p className="max-w-xs text-xs text-destructive">{error}</p> : null}
          <input ref={inputRef} className="sr-only" type="file" accept="application/pdf,.pdf" onChange={(event) => void processFile(event.target.files?.[0])} />
          <button type="button" onClick={() => inputRef.current?.click()} disabled={processing} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-50">{processing ? <LoaderCircleIcon className="size-4 animate-spin" /> : <UploadCloudIcon className="size-4" />}{processing ? "Processing…" : previewUrl ? "Replace PDF" : "Choose PDF"}</button>
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(380px,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 xl:sticky xl:top-24"><PdfPreview key={previewUrl ?? "empty-preview"} url={previewUrl} fileName={result.fileName} /></div>
        <EvidenceWorkspace result={result} />
      </div>

      <section className="overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col justify-between gap-4 border-b px-5 py-5 sm:flex-row sm:items-center lg:px-6"><div><h2 className="text-base font-semibold tracking-tight">Authorization queue</h2><p className="mt-1 text-xs text-muted-foreground">{summary.total} active packets · {summary.needsReview + summary.incomplete} require attention</p></div><div className="flex items-center gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><CheckCircle2Icon className="size-3.5 text-emerald-500" />{summary.ready} ready</span><span className="flex items-center gap-1.5"><Clock3Icon className="size-3.5 text-amber-500" />{summary.needsReview} review</span><span className="flex items-center gap-1.5"><CircleDashedIcon className="size-3.5 text-sky-500" />{summary.processing} processing</span></div></div>
        <div className="overflow-x-auto"><div className="min-w-[760px]"><div className="grid grid-cols-[minmax(260px,1.6fr)_1fr_1fr_110px_28px] gap-4 border-b bg-muted/20 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.11em] text-muted-foreground"><span>Patient & service</span><span>Payer</span><span>Readiness</span><span>Status</span><span /></div>
          {authorizationPackets.map((packet) => { const style = statusStyles[packet.status]; return <div key={packet.id} className="group relative grid grid-cols-[minmax(260px,1.6fr)_1fr_1fr_110px_28px] items-center gap-4 border-b px-6 py-4 last:border-b-0 hover:bg-muted/20"><div className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${style.rail}`} /><div className="flex min-w-0 items-center gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">{packet.initials}</div><div className="min-w-0"><p className="truncate text-sm font-semibold">{packet.patient}</p><p className="truncate text-xs text-muted-foreground">{packet.id} · {packet.service}</p></div></div><div><p className="text-sm font-medium">{packet.payer}</p><p className="text-xs text-muted-foreground">Due {packet.due}</p></div><div className="flex items-center gap-3"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${style.rail}`} style={{ width: `${packet.readiness}%` }} /></div><span className="text-xs font-semibold tabular-nums">{packet.readiness}%</span></div><span className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${style.className}`}>{style.label}</span><ChevronRightIcon className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" /></div> })}
        </div></div>
      </section>
    </div>
  )
}
