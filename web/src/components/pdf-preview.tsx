"use client"

import { ExternalLinkIcon, FileTextIcon } from "lucide-react"

export function PdfPreview({ url, fileName }: { url: string | null; fileName: string }) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileTextIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Document preview</p>
            <p className="truncate text-[11px] text-muted-foreground">{fileName}</p>
          </div>
        </div>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted">
            Open <ExternalLinkIcon className="size-3" />
          </a>
        ) : null}
      </div>
      {url ? (
        <iframe src={url} title={`PDF preview of ${fileName}`} className="h-[680px] w-full bg-muted/20" />
      ) : (
        <div className="flex h-[480px] flex-col items-center justify-center bg-muted/15 px-8 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border bg-background text-muted-foreground shadow-sm">
            <FileTextIcon className="size-6" />
          </div>
          <p className="text-sm font-semibold">Upload a PDF to preview it here</p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">The file stays in your browser for preview and is not intentionally stored by AuthReady.</p>
        </div>
      )}
    </section>
  )
}
