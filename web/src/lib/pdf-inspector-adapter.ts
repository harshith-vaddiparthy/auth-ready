import { extractPagesMarkdown, processPdf } from "@firecrawl/pdf-inspector"

import type { DocumentPage, DocumentPdfType } from "./document-types"

export type PdfInspectionResult = {
  engine: "firecrawl-pdf-inspector"
  pdfType: DocumentPdfType
  pageCount: number
  classificationConfidence: number
  pagesNeedingOcr: number[]
  markdown: string | null
  title: string | null
  processingTimeMs: number
  isComplexLayout: boolean
  pagesWithTables: number[]
  pagesWithColumns: number[]
  hasEncodingIssues: boolean
  pages: DocumentPage[]
  warnings: string[]
}

export function inspectPdf(bytes: Uint8Array): PdfInspectionResult {
  const buffer = Buffer.from(bytes)
  const result = processPdf(buffer)
  const pageResult = extractPagesMarkdown(buffer)
  const markdown = result.markdown?.trim() || null
  // processPdf returns 1-indexed page numbers; AuthReady stores zero-indexed pages.
  const pagesNeedingOcr = result.pagesNeedingOcr.map((page) => page - 1)
  const warnings = pagesNeedingOcr.map(
    (page) => `Page ${page + 1} requires OCR before this packet can be verified`,
  )

  if (result.hasEncodingIssues) {
    warnings.push("The PDF contains unreliable font encoding and requires visual review")
  }

  return {
    engine: "firecrawl-pdf-inspector",
    pdfType: result.pdfType,
    pageCount: result.pageCount,
    classificationConfidence: result.confidence,
    pagesNeedingOcr,
    markdown,
    title: result.title ?? null,
    processingTimeMs: result.processingTimeMs ?? 0,
    isComplexLayout: result.isComplexLayout ?? pageResult.isComplex,
    pagesWithTables: (result.pagesWithTables ?? pageResult.pagesWithTables).map((page) => page - 1),
    pagesWithColumns: (result.pagesWithColumns ?? pageResult.pagesWithColumns).map((page) => page - 1),
    hasEncodingIssues: result.hasEncodingIssues ?? false,
    pages: pageResult.pages.map((page) => ({
      page: page.page,
      markdown: page.markdown,
      needsOcr: page.needsOcr,
      ocrReason: page.ocrReason ?? null,
    })),
    warnings,
  }
}
