import type { DocumentPage, ExtractedField, FieldGroup } from "./document-types"

type FieldDescriptor = {
  label: string
  group: FieldGroup
  patterns: readonly RegExp[]
  required?: boolean
}

const fieldPatterns: readonly FieldDescriptor[] = [
  { label: "Patient", group: "Patient", required: true, patterns: [/patient(?: name)?\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Date of birth", group: "Patient", required: true, patterns: [/(?:date of birth|dob)\s*[:\-]\s*([^\r\n]{4,40})/i] },
  { label: "Sex", group: "Patient", patterns: [/(?:sex|gender)\s*[:\-]\s*([^\r\n]{1,30})/i] },
  { label: "Address", group: "Patient", patterns: [/(?:patient\s+)?address\s*[:\-]\s*([^\r\n]{4,140})/i] },
  { label: "Patient phone", group: "Patient", patterns: [/(?:patient|member)\s+phone\s*[:\-]\s*([^\r\n]{7,40})/i] },
  { label: "Payer", group: "Coverage", patterns: [/(?:payer|insurance(?: company)?)\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Member ID", group: "Coverage", required: true, patterns: [/(?:member|subscriber|policy)\s*(?:id|number|#)\s*[:\-]\s*([a-z0-9\-]{4,40})/i] },
  { label: "Group ID", group: "Coverage", patterns: [/(?:group)\s*(?:id|number|#)\s*[:\-]\s*([a-z0-9\-]{2,40})/i] },
  { label: "Plan", group: "Coverage", patterns: [/(?:plan|product)\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Ordering provider", group: "Provider", required: true, patterns: [/(?:ordering|referring)\s*(?:provider|physician|doctor)\s*[:\-]\s*([^\r\n]{3,80})/i, /(?:provider|physician)\s*[:\-]\s*([^\r\n]{3,80})/i] },
  { label: "NPI", group: "Provider", patterns: [/\bnpi\s*[:#\-]?\s*(\d{10})\b/i] },
  { label: "Facility", group: "Provider", patterns: [/(?:facility|practice|location)\s*[:\-]\s*([^\r\n]{3,100})/i] },
  { label: "Provider phone", group: "Provider", patterns: [/(?:provider|facility|practice)\s+phone\s*[:\-]\s*([^\r\n]{7,40})/i] },
  { label: "Requested service", group: "Clinical", required: true, patterns: [/(?:requested service|procedure|exam)\s*[:\-]\s*([^\r\n]{3,120})/i, /\b((?:MRI|CT|PET|ultrasound|x-ray)[^\r\n]{0,90})/i] },
  { label: "Diagnosis", group: "Clinical", required: true, patterns: [/(?:diagnosis|icd(?:-10)?(?: code)?)\s*[:\-]\s*([^\r\n]{3,120})/i] },
  { label: "Symptoms / indication", group: "Clinical", patterns: [/(?:symptoms?|clinical indication|reason for exam)\s*[:\-]\s*([^\r\n]{3,160})/i] },
  { label: "Symptom duration", group: "Clinical", patterns: [/(?:symptom )?duration\s*[:\-]\s*([^\r\n]{2,60})/i] },
  { label: "Prior treatment", group: "Clinical", patterns: [/(?:prior|conservative) treatment\s*[:\-]\s*([^\r\n]{2,160})/i] },
  { label: "Urgency", group: "Authorization", patterns: [/(?:urgency|priority)\s*[:\-]\s*([^\r\n]{2,40})/i] },
  { label: "Service date", group: "Authorization", patterns: [/(?:service|scheduled|procedure) date\s*[:\-]\s*([^\r\n]{4,40})/i] },
  { label: "Authorization number", group: "Authorization", patterns: [/(?:authorization|reference)(?: number| #)?\s*[:\-]\s*([a-z0-9\-]{4,40})/i] },
]

function cleanValue(value: string) {
  return value.replace(/\s+/g, " ").replace(/[|•]+$/g, "").trim().slice(0, 160)
}

function findValue(descriptor: FieldDescriptor, text: string, pages: DocumentPage[]) {
  for (const page of pages) {
    for (const pattern of descriptor.patterns) {
      const value = page.markdown.match(pattern)?.[1]
      if (value) return { value: cleanValue(value), sourcePage: page.page }
    }
  }

  for (const pattern of descriptor.patterns) {
    const value = text.match(pattern)?.[1]
    if (value) return { value: cleanValue(value), sourcePage: null }
  }

  return null
}

export function analyzeHealthcareText(rawText: string, pages: DocumentPage[] = []) {
  const text = rawText.replace(/\u0000/g, "").trim()

  if (text.length < 20) {
    return {
      status: "review" as const,
      confidence: 18,
      summary: "This PDF does not contain enough machine-readable text for reliable extraction.",
      fields: fieldPatterns.map(({ label, group }) => ({ label, group, value: "Not detected", confidence: 0, sourcePage: null })),
      warnings: [
        "OCR is required because this document contains too little reliable text",
        "A human must verify handwriting and clinical evidence",
      ],
    }
  }

  const fields: ExtractedField[] = fieldPatterns.map((descriptor) => {
    const match = findValue(descriptor, text, pages)
    return match
      ? { label: descriptor.label, group: descriptor.group, value: match.value, confidence: 94, sourcePage: match.sourcePage }
      : { label: descriptor.label, group: descriptor.group, value: "Not detected", confidence: 0, sourcePage: null }
  })

  const warnings = fields
    .filter((field) => field.confidence === 0)
    .map((field) => `${field.label} was not confidently detected`)
  const requiredLabels = new Set(fieldPatterns.filter((field) => field.required).map((field) => field.label))
  const requiredFields = fields.filter((field) => requiredLabels.has(field.label))
  const optionalFields = fields.filter((field) => !requiredLabels.has(field.label))
  const requiredRatio = requiredFields.filter((field) => field.confidence > 0).length / requiredFields.length
  const optionalRatio = optionalFields.filter((field) => field.confidence > 0).length / optionalFields.length
  const confidence = Math.round(40 + requiredRatio * 50 + optionalRatio * 10)
  const service = fields.find((field) => field.label === "Requested service" && field.confidence > 0)?.value
  const patient = fields.find((field) => field.label === "Patient" && field.confidence > 0)?.value

  return {
    status: warnings.length <= 3 ? ("ready" as const) : ("review" as const),
    confidence,
    summary: service
      ? `${service}${patient ? ` referral for ${patient}` : " referral"}, extracted from the uploaded healthcare document.`
      : "Healthcare document processed and routed for evidence review.",
    fields,
    warnings,
  }
}
