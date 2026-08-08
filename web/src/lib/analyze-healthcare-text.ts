import type { DocumentPage, ExtractedField, FieldGroup } from "./document-types"

type FieldDescriptor = {
  label: string
  group: FieldGroup
  aliases: readonly string[]
  patterns: readonly RegExp[]
  required?: boolean
}

const fieldPatterns: readonly FieldDescriptor[] = [
  { label: "Patient", group: "Patient", required: true, aliases: ["patient", "patient name", "legal name", "patient legal name"], patterns: [/patient(?: name)?\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Date of birth", group: "Patient", required: true, aliases: ["date of birth", "dob", "patient date of birth"], patterns: [/(?:date of birth|dob)\s*[:\-]\s*([^\r\n]{4,40})/i] },
  { label: "Sex", group: "Patient", aliases: ["sex", "gender", "administrative sex"], patterns: [/(?:sex|gender)\s*[:\-]\s*([^\r\n]{1,30})/i] },
  { label: "Address", group: "Patient", aliases: ["address", "patient address"], patterns: [/(?:patient\s+)?address\s*[:\-]\s*([^\r\n]{4,140})/i] },
  { label: "Patient phone", group: "Patient", aliases: ["patient phone", "member phone", "mobile phone"], patterns: [/(?:patient|member)\s+phone\s*[:\-]\s*([^\r\n]{7,40})/i] },
  { label: "Payer", group: "Coverage", aliases: ["payer", "payer name", "payer health plan", "insurance company"], patterns: [/(?:payer|insurance(?: company)?)\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Member ID", group: "Coverage", required: true, aliases: ["member id", "patient member id", "subscriber id", "policy number"], patterns: [/(?:member|subscriber|policy)\s*(?:id|number|#)\s*[:\-]\s*([a-z0-9\-]{4,40})/i] },
  { label: "Group ID", group: "Coverage", aliases: ["group id", "group number", "patient group number"], patterns: [/(?:group)\s*(?:id|number|#)\s*[:\-]\s*([a-z0-9\-]{2,40})/i] },
  { label: "Plan", group: "Coverage", aliases: ["plan", "plan product", "product"], patterns: [/(?:plan|product)\s*[:\-]\s*([^\r\n]{2,80})/i] },
  { label: "Ordering provider", group: "Provider", required: true, aliases: ["ordering provider", "ordering provider name", "referring provider", "provider"], patterns: [/(?:ordering|referring)\s*(?:provider|physician|doctor)\s*[:\-]\s*([^\r\n]{3,80})/i, /(?:provider|physician)\s*[:\-]\s*([^\r\n]{3,80})/i] },
  { label: "NPI", group: "Provider", aliases: ["npi", "ordering provider id", "synthetic provider id"], patterns: [/\bnpi\s*[:#\-]?\s*(\d{10})\b/i] },
  { label: "Facility", group: "Provider", aliases: ["facility", "facility name", "servicing facility", "servicing facility name", "practice", "location"], patterns: [/(?:facility|practice|location)\s*[:\-]\s*([^\r\n]{3,100})/i] },
  { label: "Provider phone", group: "Provider", aliases: ["provider phone", "facility phone", "practice phone"], patterns: [/(?:provider|facility|practice)\s+phone\s*[:\-]\s*([^\r\n]{7,40})/i] },
  { label: "Requested service", group: "Clinical", required: true, aliases: ["requested service", "service", "procedure", "exam"], patterns: [/(?:requested service|procedure|exam)\s*[:\-]\s*([^\r\n]{3,120})/i, /\b((?:MRI|CT|PET|ultrasound|x-ray)[^\r\n]{0,90})/i] },
  { label: "Diagnosis", group: "Clinical", required: true, aliases: ["diagnosis", "primary diagnosis", "icd 10 code"], patterns: [/(?:diagnosis|icd(?:-10)?(?: code)?)\s*[:\-]\s*([^\r\n]{3,120})/i] },
  { label: "Symptoms / indication", group: "Clinical", aliases: ["symptoms", "clinical indication", "reason for exam", "clinical question"], patterns: [/(?:symptoms?|clinical indication|reason for exam)\s*[:\-]\s*([^\r\n]{3,160})/i] },
  { label: "Symptom duration", group: "Clinical", aliases: ["symptom duration", "duration"], patterns: [/(?:symptom )?duration\s*[:\-]\s*([^\r\n]{2,60})/i] },
  { label: "Prior treatment", group: "Clinical", aliases: ["prior treatment", "conservative treatment", "conservative care"], patterns: [/(?:prior|conservative) treatment\s*[:\-]\s*([^\r\n]{2,160})/i] },
  { label: "Urgency", group: "Authorization", aliases: ["urgency", "priority", "request priority"], patterns: [/(?:urgency|priority)\s*[:\-]\s*([^\r\n]{2,40})/i] },
  { label: "Service date", group: "Authorization", aliases: ["service date", "scheduled date", "procedure date", "requested start date", "requested date range"], patterns: [/(?:service|scheduled|procedure) date\s*[:\-]\s*([^\r\n]{4,40})/i] },
  { label: "Authorization number", group: "Authorization", aliases: ["authorization number", "authorization request id", "reference number"], patterns: [/(?:authorization|reference)(?: number| #)?\s*[:\-]\s*([a-z0-9\-]{4,40})/i] },
]

function cleanValue(value: string) {
  return value.replace(/\s+/g, " ").replace(/[|•]+$/g, "").trim().slice(0, 160)
}

function normalizeKey(value: string) {
  return value
    .replace(/[*_`]/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function matchesAlias(value: string, descriptor: FieldDescriptor) {
  const key = normalizeKey(value)
  return descriptor.aliases.some((alias) => normalizeKey(alias) === key)
}

function findStructuredValue(descriptor: FieldDescriptor, markdown: string) {
  const tableHeaders = new Set([
    "address",
    "contact",
    "evidence source",
    "field",
    "name specialty",
    "primary evidence page",
    "scheduling contact",
    "synthetic identifier",
    "value",
  ])

  for (const line of markdown.split(/\r?\n/)) {
    if (line.trimStart().startsWith("|")) {
      const cells = line
        .split("|")
        .map((cell) => cleanValue(cell.replace(/<br\s*\/?>/gi, " ")))
        .filter((cell) => cell && !/^[-:\s]+$/.test(cell))

      for (let index = 0; index < cells.length - 1; index += 1) {
        if (matchesAlias(cells[index], descriptor) && !tableHeaders.has(normalizeKey(cells[index + 1]))) {
          return cells[index + 1]
        }
      }
    }

    const boldPairs = line.matchAll(/\*\*([^*]{2,90})\*\*\s*([^*|\r\n]{1,180}?)(?=\s+\*\*|$)/g)
    for (const pair of boldPairs) {
      if (matchesAlias(pair[1], descriptor)) return cleanValue(pair[2])
    }
  }

  return null
}

function findValue(descriptor: FieldDescriptor, text: string, pages: DocumentPage[]) {
  for (const page of pages) {
    const structuredValue = findStructuredValue(descriptor, page.markdown)
    if (structuredValue) return { value: structuredValue, sourcePage: page.page }

    for (const pattern of descriptor.patterns) {
      const value = page.markdown.match(pattern)?.[1]
      if (value) return { value: cleanValue(value), sourcePage: page.page }
    }
  }

  const structuredValue = findStructuredValue(descriptor, text)
  if (structuredValue) return { value: structuredValue, sourcePage: null }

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
