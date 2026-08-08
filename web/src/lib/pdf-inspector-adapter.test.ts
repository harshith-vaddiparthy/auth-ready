import { beforeEach, describe, expect, it, vi } from "vitest"

const { processPdfMock, extractPagesMarkdownMock } = vi.hoisted(() => ({
  processPdfMock: vi.fn(),
  extractPagesMarkdownMock: vi.fn(),
}))

vi.mock("@firecrawl/pdf-inspector", () => ({
  processPdf: processPdfMock,
  extractPagesMarkdown: extractPagesMarkdownMock,
}))

import { inspectPdf } from "./pdf-inspector-adapter"

describe("inspectPdf", () => {
  beforeEach(() => {
    processPdfMock.mockReset()
    extractPagesMarkdownMock.mockReset()
    extractPagesMarkdownMock.mockReturnValue({
      pages: [],
      pagesWithTables: [],
      pagesWithColumns: [],
      pagesNeedingOcr: [],
      ocrReasonsByPage: [],
      isComplex: false,
    })
  })

  it("keeps usable Markdown for a text PDF", () => {
    processPdfMock.mockReturnValue({
      pdfType: "TextBased",
      pageCount: 2,
      pagesNeedingOcr: [],
      confidence: 0.98,
      markdown: "# Referral\nPatient Name: Maya S.",
    })

    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({
      engine: "firecrawl-pdf-inspector",
      pdfType: "TextBased",
      pageCount: 2,
      classificationConfidence: 0.98,
      pagesNeedingOcr: [],
      markdown: "# Referral\nPatient Name: Maya S.",
      warnings: [],
    })
  })

  it("keeps native text but requires review for a mixed PDF", () => {
    processPdfMock.mockReturnValue({
      pdfType: "Mixed",
      pageCount: 3,
      pagesNeedingOcr: [2],
      confidence: 0.9,
      markdown: "Patient Name: Maya S.",
    })

    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({
      pdfType: "Mixed",
      pagesNeedingOcr: [1],
      warnings: ["Page 2 requires OCR before this packet can be verified"],
    })
  })

  it("does not fabricate text for a scanned PDF", () => {
    processPdfMock.mockReturnValue({
      pdfType: "Scanned",
      pageCount: 1,
      pagesNeedingOcr: [1],
      confidence: 0.96,
      markdown: null,
    })

    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({
      pdfType: "Scanned",
      markdown: null,
      pagesNeedingOcr: [0],
    })
  })

  it("normalizes rich layout and page extraction metadata", () => {
    processPdfMock.mockReturnValue({
      pdfType: "Mixed",
      pageCount: 2,
      pagesNeedingOcr: [2],
      confidence: 0.95,
      markdown: "Patient Name: Maya",
      processingTimeMs: 42,
      title: "Referral",
      isComplexLayout: true,
      pagesWithTables: [1],
      pagesWithColumns: [2],
      hasEncodingIssues: false,
      ocrReasonsByPage: [{ page: 2, reasons: ["image_only"] }],
    })
    extractPagesMarkdownMock.mockReturnValue({
      pages: [
        { page: 0, markdown: "Patient Name: Maya", needsOcr: false },
        { page: 1, markdown: "", needsOcr: true, ocrReason: "image_only" },
      ],
      pagesWithTables: [1],
      pagesWithColumns: [2],
      pagesNeedingOcr: [2],
      ocrReasonsByPage: [{ page: 2, reasons: ["image_only"] }],
      isComplex: true,
    })

    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({
      title: "Referral",
      processingTimeMs: 42,
      isComplexLayout: true,
      pagesWithTables: [0],
      pagesWithColumns: [1],
      pages: [
        { page: 0, markdown: "Patient Name: Maya", needsOcr: false, ocrReason: null },
        { page: 1, markdown: "", needsOcr: true, ocrReason: "image_only" },
      ],
    })
  })
})
