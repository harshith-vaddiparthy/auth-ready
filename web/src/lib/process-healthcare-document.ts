import { analyzeHealthcareText } from "./analyze-healthcare-text"
import type { PdfInspectionResult } from "./pdf-inspector-adapter"

export function processHealthcareDocument(inspection: PdfInspectionResult) {
  const analysis = analyzeHealthcareText(inspection.markdown ?? "", inspection.pages)
  const requiresPdfReview =
    inspection.pdfType !== "TextBased" ||
    inspection.pagesNeedingOcr.length > 0 ||
    inspection.warnings.length > 0

  return {
    ...inspection,
    ...analysis,
    status: requiresPdfReview ? ("review" as const) : analysis.status,
    warnings: [...inspection.warnings, ...analysis.warnings],
  }
}
