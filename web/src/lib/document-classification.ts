export type DocumentPdfType = "TextBased" | "Scanned" | "ImageBased" | "Mixed"

export function normalizeDocumentClassification(result: {
  pdfType?: DocumentPdfType
  pagesNeedingOcr?: number[]
}) {
  return {
    pdfType: result.pdfType ?? ("TextBased" as const),
    pagesNeedingOcr: result.pagesNeedingOcr ?? [],
  }
}
