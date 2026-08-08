export type DocumentPdfType = "TextBased" | "Scanned" | "ImageBased" | "Mixed"

export type FieldGroup = "Patient" | "Coverage" | "Provider" | "Clinical" | "Authorization"

export type ExtractedField = {
  label: string
  group: FieldGroup
  value: string
  confidence: number
  sourcePage: number | null
}

export type DocumentPage = {
  page: number
  markdown: string
  needsOcr: boolean
  ocrReason: string | null
}

export type ProcessResult = {
  documentId: string
  fileName: string
  pages: DocumentPage[]
  pageCount: number
  engine: "firecrawl-pdf-inspector"
  pdfType: DocumentPdfType
  classificationConfidence: number
  pagesNeedingOcr: number[]
  title: string | null
  processingTimeMs: number
  isComplexLayout: boolean
  pagesWithTables: number[]
  pagesWithColumns: number[]
  hasEncodingIssues: boolean
  markdown: string | null
  status: "ready" | "review"
  confidence: number
  summary: string
  fields: ExtractedField[]
  warnings: string[]
  textCharacters: number
}
