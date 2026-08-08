import { describe, expect, it } from "vitest"

import { analyzeHealthcareText } from "./analyze-healthcare-text"

describe("analyzeHealthcareText", () => {
  it("extracts common authorization fields from a text PDF", () => {
    const result = analyzeHealthcareText(`
      Patient Name: Maya Srinivasan
      Date of Birth: 04/14/1987
      Member ID: NC-4829017
      Requested Service: MRI lumbar spine
      Ordering Provider: Dr. Evelyn Chen
      Diagnosis: M54.16 Lumbar radiculopathy
    `)

    expect(result.fields.find((field) => field.label === "Patient")?.value).toBe("Maya Srinivasan")
    expect(result.fields.find((field) => field.label === "Member ID")?.value).toBe("NC-4829017")
    expect(result.confidence).toBeGreaterThan(70)
  })

  it("routes documents without machine-readable text to review", () => {
    const result = analyzeHealthcareText("")
    expect(result.status).toBe("review")
    expect(result.warnings[0]).toContain("OCR")
  })
})
