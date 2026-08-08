import { describe, expect, it } from "vitest"

import { processHealthcareDocument } from "./process-healthcare-document"

describe("processHealthcareDocument", () => {
  it("forces review when PDF Inspector identifies OCR-needed pages", () => {
    const result = processHealthcareDocument({
      engine: "firecrawl-pdf-inspector",
      pdfType: "Mixed",
      pageCount: 2,
      classificationConfidence: 0.96,
      pagesNeedingOcr: [1],
      title: "Lumbar MRI referral",
      processingTimeMs: 41,
      isComplexLayout: true,
      pagesWithTables: [0],
      pagesWithColumns: [0],
      hasEncodingIssues: false,
      pages: [
        { page: 0, markdown: "Patient Name: Maya Srinivasan", needsOcr: false, ocrReason: null },
        { page: 1, markdown: "", needsOcr: true, ocrReason: "image_only" },
      ],
      markdown: [
        "Patient Name: Maya Srinivasan",
        "Date of Birth: 04/14/1987",
        "Member ID: NC-4829017",
        "Requested Service: MRI lumbar spine",
        "Ordering Provider: Dr. Evelyn Chen",
        "Diagnosis: M54.16",
      ].join("\n"),
      warnings: ["Page 2 requires OCR before this packet can be verified"],
    })

    expect(result.status).toBe("review")
    expect(result.warnings).toContain(
      "Page 2 requires OCR before this packet can be verified",
    )
    expect(result).toMatchObject({
      title: "Lumbar MRI referral",
      markdown: expect.stringContaining("Patient Name"),
      pages: [
        { page: 0, needsOcr: false },
        { page: 1, needsOcr: true },
      ],
      pagesWithTables: [0],
    })
  })
})
