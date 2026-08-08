export type HealthcareField = {
  label: string
  value: string
  confidence: number
}

const fieldPatterns = [
  { label: "Patient", patterns: [/patient(?: name)?\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Date of birth", patterns: [/(?:date of birth|dob)\s*[:\-]\s*([^\r\n]{4,40})/i] },
  { label: "Member ID", patterns: [/(?:member|subscriber|policy)\s*(?:id|number|#)\s*[:\-]\s*([a-z0-9\-]{4,40})/i] },
  { label: "Requested service", patterns: [/(?:requested service|procedure|exam)\s*[:\-]\s*([^\r\n]{3,100})/i, /\b((?:MRI|CT|PET|ultrasound|x-ray)[^\r\n]{0,70})/i] },
  { label: "Ordering provider", patterns: [/(?:ordering|referring)\s*(?:provider|physician|doctor)\s*[:\-]\s*([^\r\n]{3,80})/i, /(?:provider|physician)\s*[:\-]\s*([^\r\n]{3,80})/i] },
  { label: "Diagnosis", patterns: [/(?:diagnosis|icd(?:-10)?(?: code)?)\s*[:\-]\s*([^\r\n]{3,100})/i] },
] as const

function cleanValue(value: string) {
  return value.replace(/\s+/g, " ").replace(/[|•]+$/g, "").trim().slice(0, 100)
}

export function analyzeHealthcareText(rawText: string) {
  const text = rawText.replace(/\u0000/g, "").trim()

  if (text.length < 20) {
    return {
      status: "review" as const,
      confidence: 18,
      summary: "This PDF does not contain enough machine-readable text for reliable extraction.",
      fields: fieldPatterns.map(({ label }) => ({ label, value: "Not detected", confidence: 0 })),
      warnings: [
        "OCR is required because this appears to be a scanned or image-only PDF",
        "A human must verify handwriting and clinical evidence",
      ],
    }
  }

  const fields: HealthcareField[] = fieldPatterns.map(({ label, patterns }) => {
    for (const pattern of patterns) {
      const value = text.match(pattern)?.[1]
      if (value) return { label, value: cleanValue(value), confidence: 94 }
    }
    return { label, value: "Not detected", confidence: 0 }
  })

  const detected = fields.filter((field) => field.confidence > 0)
  const warnings = fields
    .filter((field) => field.confidence === 0)
    .map((field) => `${field.label} was not confidently detected`)
  const confidence = Math.round(38 + (detected.length / fields.length) * 57)
  const service = fields.find((field) => field.label === "Requested service" && field.confidence > 0)?.value
  const patient = fields.find((field) => field.label === "Patient" && field.confidence > 0)?.value

  return {
    status: warnings.length <= 1 ? ("ready" as const) : ("review" as const),
    confidence,
    summary: service
      ? `${service}${patient ? ` referral for ${patient}` : " referral"}, extracted from the uploaded healthcare document.`
      : "Healthcare document processed and routed for evidence review.",
    fields,
    warnings,
  }
}
