import { describe, expect, it } from "vitest"

import { normalizeDocumentClassification } from "./document-classification"

describe("normalizeDocumentClassification", () => {
  it("supplies safe defaults for a pre-integration result kept by Fast Refresh", () => {
    expect(normalizeDocumentClassification({})).toEqual({
      pdfType: "TextBased",
      pagesNeedingOcr: [],
    })
  })
})
