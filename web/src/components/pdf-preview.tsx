"use client"

import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LoaderCircleIcon,
  MinusIcon,
  PlusIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

export function PdfPreview({ url, fileName }: { url: string | null; fileName: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const documentRef = useRef<PDFDocumentProxy | null>(null)
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null)
  const renderTaskRef = useRef<RenderTask | null>(null)
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [scale, setScale] = useState(1)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    renderTaskRef.current?.cancel()
    renderTaskRef.current = null
    void loadingTaskRef.current?.destroy()
    loadingTaskRef.current = null
    documentRef.current = null

    if (!url) return

    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist")
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString()

        const loadingTask = pdfjs.getDocument({ url })
        loadingTaskRef.current = loadingTask
        const document = await loadingTask.promise

        if (cancelled) {
          await loadingTask.destroy()
          return
        }

        documentRef.current = document
        setPageCount(document.numPages)
      } catch (caughtError) {
        if (!cancelled) {
          setError(caughtError instanceof Error ? caughtError.message : "The PDF preview could not be rendered.")
          setLoading(false)
        }
      }
    })()

    return () => {
      cancelled = true
      renderTaskRef.current?.cancel()
      renderTaskRef.current = null
      void loadingTaskRef.current?.destroy()
      loadingTaskRef.current = null
      documentRef.current = null
    }
  }, [url])

  useEffect(() => {
    const document = documentRef.current
    const canvas = canvasRef.current
    if (!document || !canvas || pageCount === 0) return

    let cancelled = false
    void (async () => {
      try {
        const pdfPage = await document.getPage(page)
        if (cancelled) return

        const viewport = pdfPage.getViewport({ scale: 1.25 * scale })
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
        const context = canvas.getContext("2d")
        if (!context) throw new Error("Canvas rendering is not available in this browser.")

        canvas.width = Math.floor(viewport.width * pixelRatio)
        canvas.height = Math.floor(viewport.height * pixelRatio)
        canvas.style.width = `${Math.floor(viewport.width)}px`
        canvas.style.height = `${Math.floor(viewport.height)}px`

        const renderTask = pdfPage.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
        })
        renderTaskRef.current = renderTask
        await renderTask.promise
      } catch (caughtError) {
        if (!cancelled && !(caughtError instanceof Error && caughtError.name === "RenderingCancelledException")) {
          setError(caughtError instanceof Error ? caughtError.message : "The PDF page could not be rendered.")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      renderTaskRef.current?.cancel()
      renderTaskRef.current = null
    }
  }, [page, pageCount, scale])

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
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
        <>
          <div className="flex items-center justify-between gap-3 border-b bg-muted/10 px-3 py-2">
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Previous PDF page" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(""); setPage((current) => Math.max(1, current - 1)) }} className="flex size-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"><ChevronLeftIcon className="size-4" /></button>
              <button type="button" aria-label="Next PDF page" disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setError(""); setPage((current) => Math.min(pageCount, current + 1)) }} className="flex size-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"><ChevronRightIcon className="size-4" /></button>
              <span className="ml-2 text-xs font-medium tabular-nums">Page {page} of {pageCount || "—"}</span>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Zoom PDF out" disabled={scale <= 0.75 || loading} onClick={() => { setLoading(true); setError(""); setScale((current) => Math.max(0.75, current - 0.25)) }} className="flex size-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"><MinusIcon className="size-3.5" /></button>
              <span className="w-12 text-center text-[11px] font-medium tabular-nums text-muted-foreground">{Math.round(scale * 100)}%</span>
              <button type="button" aria-label="Zoom PDF in" disabled={scale >= 1.75 || loading} onClick={() => { setLoading(true); setError(""); setScale((current) => Math.min(1.75, current + 0.25)) }} className="flex size-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:text-foreground disabled:opacity-35"><PlusIcon className="size-3.5" /></button>
            </div>
          </div>
          <div className="relative h-[680px] w-full min-w-0 max-w-full overflow-auto bg-muted/30 p-4">
            <canvas ref={canvasRef} aria-label={`Rendered page ${page} of ${fileName}`} className="mx-auto block max-w-none bg-white shadow-md" />
            {loading ? <div className="absolute inset-0 flex items-center justify-center bg-muted/55 backdrop-blur-[1px]"><div className="flex items-center gap-2 rounded-full border bg-background px-3 py-2 text-xs font-medium shadow-sm"><LoaderCircleIcon className="size-4 animate-spin text-primary" />Rendering page…</div></div> : null}
            {error ? <div className="absolute inset-0 flex items-center justify-center p-8 text-center"><div className="max-w-sm rounded-xl border bg-background p-5 shadow-sm"><p className="text-sm font-semibold">Preview unavailable</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{error}</p><a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium hover:bg-muted">Open the PDF <ExternalLinkIcon className="size-3" /></a></div></div> : null}
          </div>
        </>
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
