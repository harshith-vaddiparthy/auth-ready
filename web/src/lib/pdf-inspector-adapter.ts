import { processPdf } from "@firecrawl/pdf-inspector"

export type PdfType = "TextBased" | "Scanned" | "ImageBased" | "Mixed"

export type PdfInspectionResult = {
  engine: "firecrawl-pdf-inspector"
  pdfType: PdfType
  pageCount: number
  classificationConfidence: number
  pagesNeedingOcr: number[]
  markdown: string | null
  warnings: string[]
}

export function inspectPdf(bytes: Uint8Array): PdfInspectionResult {
  const result = processPdf(Buffer.from(bytes))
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
    warnings,
  }
}
