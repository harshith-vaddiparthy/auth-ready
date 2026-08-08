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

  it("extracts grouped healthcare and authorization evidence", () => {
    const result = analyzeHealthcareText(`
Patient Name: Maya Srinivasan
Date of Birth: 04/14/1987
Sex: Female
Address: 42 Cedar Avenue, Austin, TX 78701
Patient Phone: (512) 555-0187
Payer: NorthCare
Member ID: NC-4829017
Group ID: GRP-8821
Plan: NorthCare Gold PPO
Ordering Provider: Dr. Evelyn Chen
NPI: 1234567890
Facility: Austin Imaging Center
Provider Phone: (512) 555-0199
Requested Service: MRI lumbar spine without contrast
Diagnosis: M54.16 Lumbar radiculopathy
Symptoms: Persistent lower back pain with right leg numbness
Symptom Duration: 8 weeks
Prior Treatment: Six weeks of physical therapy and NSAIDs
Urgency: Routine
Service Date: 08/21/2026
Authorization Number: PA-774920
    `)
    const field = (label: string) => result.fields.find((item) => item.label === label)

    expect(field("Payer")).toMatchObject({ value: "NorthCare", group: "Coverage" })
    expect(field("NPI")).toMatchObject({ value: "1234567890", group: "Provider" })
    expect(field("Prior treatment")?.value).toContain("physical therapy")
    expect(field("Authorization number")?.value).toBe("PA-774920")
    expect(field("Patient phone")?.group).toBe("Patient")
  })
})
