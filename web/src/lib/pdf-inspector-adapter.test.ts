import { beforeEach, describe, expect, it, vi } from "vitest"

const { processPdfMock } = vi.hoisted(() => ({ processPdfMock: vi.fn() }))

vi.mock("@firecrawl/pdf-inspector", () => ({ processPdf: processPdfMock }))

import { inspectPdf } from "./pdf-inspector-adapter"

describe("inspectPdf", () => {
  beforeEach(() => processPdfMock.mockReset())

  it("keeps usable Markdown for a text PDF", () => {
    processPdfMock.mockReturnValue({
      pdfType: "TextBased",
      pageCount: 2,
      pagesNeedingOcr: [],
      confidence: 0.98,
      markdown: "# Referral\nPatient Name: Maya S.",
    })

    expect(inspectPdf(new Uint8Array([1]))).toEqual({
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
})
