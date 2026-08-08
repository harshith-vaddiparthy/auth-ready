# PDF Inspector Adapter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace AuthReady's `unpdf` extraction path with a tested Firecrawl PDF Inspector adapter that visibly classifies uploaded PDFs and routes OCR-needed pages to review.

**Architecture:** The Next.js upload route passes PDF bytes to one application-owned adapter. The adapter normalizes Firecrawl's native result into a stable AuthReady contract; healthcare extraction consumes its Markdown, while scanned and mixed pages produce explicit review warnings.

**Tech Stack:** Next.js 16 App Router, TypeScript, Vitest, `@firecrawl/pdf-inspector` native Node bindings, React 19.

---

## File map

- Create `web/src/lib/pdf-inspector-adapter.ts`: own the Firecrawl dependency and normalize its result.
- Create `web/src/lib/pdf-inspector-adapter.test.ts`: verify text, mixed, and scanned routing without real PDF fixtures.
- Create `web/src/lib/process-healthcare-document.ts`: compose PDF inspection with healthcare field extraction.
- Create `web/src/lib/process-healthcare-document.test.ts`: prove OCR-needed pages always force human review.
- Modify `web/src/app/api/documents/process/route.ts`: replace `unpdf` with the adapter and preserve the dashboard response contract.
- Modify `web/src/components/document-intelligence.tsx`: display detected PDF type and OCR-needed pages.
- Modify `web/next.config.ts`: keep the native package external to the server bundle if Next.js requires it.
- Modify `web/package.json` and `web/pnpm-lock.yaml`: add PDF Inspector and remove `unpdf`.

### Task 1: Install and verify the native package

**Files:**
- Modify: `web/package.json`
- Modify: `web/pnpm-lock.yaml`

- [ ] **Step 1: Add PDF Inspector**

Run from `web/`:

```bash
pnpm add @firecrawl/pdf-inspector
```

Expected: `@firecrawl/pdf-inspector` and the macOS ARM64 optional binary appear in the lockfile.

- [ ] **Step 2: Verify the native binding loads**

```bash
node --input-type=module -e "import('@firecrawl/pdf-inspector').then(m => console.log(typeof m.processPdf, typeof m.classifyPdf))"
```

Expected: `function function`.

- [ ] **Step 3: Commit the dependency**

```bash
git add web/package.json web/pnpm-lock.yaml
git commit -m "build: add Firecrawl PDF Inspector"
```

### Task 2: Build the adapter with classification tests

**Files:**
- Create: `web/src/lib/pdf-inspector-adapter.test.ts`
- Create: `web/src/lib/pdf-inspector-adapter.ts`

- [ ] **Step 1: Write the failing adapter tests**

Create tests that mock `processPdf` and assert all routing branches:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest"

const processPdf = vi.fn()
vi.mock("@firecrawl/pdf-inspector", () => ({ processPdf }))

import { inspectPdf } from "./pdf-inspector-adapter"

describe("inspectPdf", () => {
  beforeEach(() => processPdf.mockReset())

  it("keeps usable Markdown for a text PDF", () => {
    processPdf.mockReturnValue({ pdfType: "TextBased", pageCount: 2, pagesNeedingOcr: [], confidence: 0.98, markdown: "# Referral\nPatient Name: Maya S." })
    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({ pdfType: "TextBased", pageCount: 2, pagesNeedingOcr: [], markdown: "# Referral\nPatient Name: Maya S.", warnings: [] })
  })

  it("keeps native text but requires review for a mixed PDF", () => {
    processPdf.mockReturnValue({ pdfType: "Mixed", pageCount: 3, pagesNeedingOcr: [1], confidence: 0.9, markdown: "Patient Name: Maya S." })
    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({ pdfType: "Mixed", pagesNeedingOcr: [1], warnings: ["Page 2 requires OCR before this packet can be verified"] })
  })

  it("does not fabricate text for a scanned PDF", () => {
    processPdf.mockReturnValue({ pdfType: "Scanned", pageCount: 1, pagesNeedingOcr: [0], confidence: 0.96, markdown: null })
    expect(inspectPdf(new Uint8Array([1]))).toMatchObject({ pdfType: "Scanned", markdown: null, pagesNeedingOcr: [0] })
  })
})
```

- [ ] **Step 2: Run the tests and verify the missing-module failure**

```bash
pnpm test -- src/lib/pdf-inspector-adapter.test.ts
```

Expected: FAIL because `./pdf-inspector-adapter` does not exist.

- [ ] **Step 3: Implement the adapter**

Create `inspectPdf(bytes)` with the stable fields from the approved spec:

```ts
import { processPdf } from "@firecrawl/pdf-inspector"

export type PdfType = "TextBased" | "Scanned" | "ImageBased" | "Mixed"

export type PdfInspectionResult = {
  engine: "firecrawl-pdf-inspector"
  pdfType: PdfType
  pageCount: number
  classificationConfidence: number
  pagesNeedingOcr: number[]
  markdown: string | null
  warnings: string[]
}

export function inspectPdf(bytes: Uint8Array): PdfInspectionResult {
  const result = processPdf(Buffer.from(bytes))
  const markdown = result.markdown?.trim() || null
  const pagesNeedingOcr = result.pagesNeedingOcr ?? []
  const warnings = pagesNeedingOcr.map(
    (page) => `Page ${page + 1} requires OCR before this packet can be verified`,
  )

  return {
    engine: "firecrawl-pdf-inspector",
    pdfType: result.pdfType as PdfType,
    pageCount: result.pageCount,
    classificationConfidence: result.confidence,
    pagesNeedingOcr,
    markdown,
    warnings,
  }
}
```

- [ ] **Step 4: Run the adapter tests**

```bash
pnpm test -- src/lib/pdf-inspector-adapter.test.ts
```

Expected: three passing adapter tests.

- [ ] **Step 5: Commit the adapter**

```bash
git add web/src/lib/pdf-inspector-adapter.ts web/src/lib/pdf-inspector-adapter.test.ts
git commit -m "feat: add PDF Inspector adapter"
```

### Task 3: Connect the upload route

**Files:**
- Create: `web/src/lib/process-healthcare-document.test.ts`
- Create: `web/src/lib/process-healthcare-document.ts`
- Modify: `web/src/app/api/documents/process/route.ts`
- Modify: `web/next.config.ts`

- [ ] **Step 1: Write a failing response-contract test**

Create a pure composition test that proves a mixed PDF forces review even when all healthcare fields are present:

```ts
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
      markdown: "Patient Name: Maya Srinivasan\nDate of Birth: 04/14/1987\nMember ID: NC-4829017\nRequested Service: MRI lumbar spine\nOrdering Provider: Dr. Evelyn Chen\nDiagnosis: M54.16",
      warnings: ["Page 2 requires OCR before this packet can be verified"],
    })

    expect(result.status).toBe("review")
    expect(result.warnings).toContain("Page 2 requires OCR before this packet can be verified")
  })
})
```

- [ ] **Step 2: Run the focused test and verify it fails**

```bash
pnpm test -- src/lib/pdf-inspector-adapter.test.ts
```

Expected: FAIL because `process-healthcare-document.ts` does not exist.

- [ ] **Step 3: Replace the parser in the route**

Create the composition helper:

```ts
import { analyzeHealthcareText } from "./analyze-healthcare-text"
import type { PdfInspectionResult } from "./pdf-inspector-adapter"

export function processHealthcareDocument(inspection: PdfInspectionResult) {
  const analysis = analyzeHealthcareText(inspection.markdown ?? "")
  return {
    ...analysis,
    status: inspection.pagesNeedingOcr.length > 0 ? ("review" as const) : analysis.status,
    warnings: [...inspection.warnings, ...analysis.warnings],
  }
}
```

Then replace `unpdf` in the route with `inspectPdf(bytes)` and `processHealthcareDocument(inspection)`. Return `engine`, `pdfType`, `classificationConfidence`, and `pagesNeedingOcr` along with the existing document fields. Keep the 15 MB limit and safe error response.

Run `pnpm build`. If Next.js reports that it cannot bundle the native `.node` binary, add this exact configuration:

```ts
const nextConfig: NextConfig = {
  serverExternalPackages: ["@firecrawl/pdf-inspector"],
}
```

- [ ] **Step 4: Run the focused and existing tests**

```bash
pnpm test
```

Expected: all analyzer, data, adapter, and response tests pass.

- [ ] **Step 5: Commit the route integration**

```bash
git add web/src/app/api/documents/process/route.ts web/next.config.ts web/src/lib/process-healthcare-document.ts web/src/lib/process-healthcare-document.test.ts
git commit -m "feat: route PDF uploads through PDF Inspector"
```

### Task 4: Make classification visible and remove the old parser

**Files:**
- Modify: `web/src/components/document-intelligence.tsx`
- Modify: `web/package.json`
- Modify: `web/pnpm-lock.yaml`

- [ ] **Step 1: Extend the client result contract**

Add:

```ts
engine: "firecrawl-pdf-inspector"
pdfType: "TextBased" | "Scanned" | "ImageBased" | "Mixed"
classificationConfidence: number
pagesNeedingOcr: number[]
```

Give the synthetic sample the same fields so the page renders before upload.

- [ ] **Step 2: Display the classification**

Add a compact badge beside the page count and an OCR warning when needed:

```tsx
const pdfTypeLabels = {
  TextBased: "Text PDF",
  Mixed: "Mixed PDF",
  Scanned: "Scanned PDF",
  ImageBased: "Image PDF",
} as const

<span>{pdfTypeLabels[result.pdfType]}</span>

{result.pagesNeedingOcr.length > 0 ? (
  <p>
    OCR required on {result.pagesNeedingOcr.map((page) => page + 1).join(", ")}
  </p>
) : null}
```

- [ ] **Step 3: Remove `unpdf`**

```bash
pnpm remove unpdf
```

Expected: `unpdf` disappears from `package.json` and the lockfile.

- [ ] **Step 4: Run complete verification**

```bash
pnpm test
pnpm lint
pnpm build
```

Expected: all tests pass, ESLint exits cleanly, and the production route list includes `/api/documents/process`, `/dashboard`, `/review`, and `/operations`.

- [ ] **Step 5: Verify the live browser**

Open `http://127.0.0.1:3000/dashboard`, confirm the upload surface and classification badge render without horizontal overflow, then confirm `/review` and `/operations` still load.

- [ ] **Step 6: Commit the visible integration**

```bash
git add web/package.json web/pnpm-lock.yaml web/src/components/document-intelligence.tsx
git commit -m "feat: show PDF classification in AuthReady"
```
