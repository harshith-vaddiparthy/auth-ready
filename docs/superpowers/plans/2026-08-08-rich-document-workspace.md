# Rich Document Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `/dashboard` into a split PDF preview and high-information evidence workspace using richer PDF Inspector output.

**Architecture:** Extend the existing adapter with page-level Markdown and layout metadata, expand deterministic healthcare extraction, return one shared rich result contract, and split the current large client component into preview and evidence components. The uploaded PDF remains browser-local for preview and server-memory-only during processing.

**Tech Stack:** Next.js 16, React 19, TypeScript, Firecrawl PDF Inspector, Vitest, Tailwind CSS.

---

## File map

- Create `web/src/lib/document-types.ts`: shared client/server result contract.
- Modify `web/src/lib/pdf-inspector-adapter.ts`: normalize rich and page-level PDF metadata.
- Modify `web/src/lib/pdf-inspector-adapter.test.ts`: verify page and index normalization.
- Modify `web/src/lib/analyze-healthcare-text.ts`: expand deterministic field extraction and groups.
- Modify `web/src/lib/analyze-healthcare-text.test.ts`: verify expanded fields and missing values.
- Modify `web/src/lib/process-healthcare-document.ts`: pass rich inspection into analysis.
- Modify `web/src/app/api/documents/process/route.ts`: return the rich contract.
- Create `web/src/lib/pdf-preview-url.ts` and test: own object-URL cleanup behavior.
- Create `web/src/components/pdf-preview.tsx`: render the actual uploaded PDF.
- Create `web/src/components/evidence-workspace.tsx`: render metadata, fields, pages, raw Markdown, and findings.
- Modify `web/src/components/document-intelligence.tsx`: coordinate upload, preview, and the existing queue.

### Task 1: Rich PDF Inspector contract

**Files:**
- Create: `web/src/lib/document-types.ts`
- Modify: `web/src/lib/pdf-inspector-adapter.ts`
- Modify: `web/src/lib/pdf-inspector-adapter.test.ts`

- [ ] **Step 1: Extend the adapter test first**

Mock both native calls and assert normalized metadata:

```ts
const { processPdfMock, extractPagesMarkdownMock } = vi.hoisted(() => ({
  processPdfMock: vi.fn(),
  extractPagesMarkdownMock: vi.fn(),
}))

vi.mock("@firecrawl/pdf-inspector", () => ({
  processPdf: processPdfMock,
  extractPagesMarkdown: extractPagesMarkdownMock,
}))

it("normalizes rich layout and page extraction metadata", () => {
  processPdfMock.mockReturnValue({
    pdfType: "Mixed", pageCount: 2, pagesNeedingOcr: [2], confidence: 0.95,
    markdown: "Patient Name: Maya", processingTimeMs: 42, title: "Referral",
    isComplexLayout: true, pagesWithTables: [1], pagesWithColumns: [2],
    hasEncodingIssues: false, ocrReasonsByPage: [{ page: 2, reasons: ["image_only"] }],
  })
  extractPagesMarkdownMock.mockReturnValue({
    pages: [
      { page: 0, markdown: "Patient Name: Maya", needsOcr: false },
      { page: 1, markdown: "", needsOcr: true, ocrReason: "image_only" },
    ],
    pagesWithTables: [1], pagesWithColumns: [2], pagesNeedingOcr: [2],
    ocrReasonsByPage: [{ page: 2, reasons: ["image_only"] }], isComplex: true,
  })

  expect(inspectPdf(new Uint8Array([1]))).toMatchObject({
    title: "Referral", processingTimeMs: 42, isComplexLayout: true,
    pagesWithTables: [0], pagesWithColumns: [1],
    pages: [{ page: 0, needsOcr: false }, { page: 1, needsOcr: true }],
  })
})
```

- [ ] **Step 2: Run the focused test and confirm failure**

Run: `cd web && pnpm test -- src/lib/pdf-inspector-adapter.test.ts`  
Expected: FAIL because the adapter does not call `extractPagesMarkdown` or return rich metadata.

- [ ] **Step 3: Add the shared contract and adapter implementation**

Define `DocumentPage`, `ExtractedField`, `FieldGroup`, `DocumentPdfType`, and `ProcessResult` in `document-types.ts`. Extend `PdfInspectionResult` with `title`, `processingTimeMs`, `isComplexLayout`, `pagesWithTables`, `pagesWithColumns`, `hasEncodingIssues`, `markdown`, and `pages`. Convert all 1-indexed package arrays to zero-indexed application arrays.

```ts
const result = processPdf(Buffer.from(bytes))
const pageResult = extractPagesMarkdown(Buffer.from(bytes))

return {
  title: result.title ?? null,
  processingTimeMs: result.processingTimeMs,
  isComplexLayout: result.isComplexLayout,
  pagesWithTables: result.pagesWithTables.map((page) => page - 1),
  pagesWithColumns: result.pagesWithColumns.map((page) => page - 1),
  hasEncodingIssues: result.hasEncodingIssues,
  pages: pageResult.pages.map((page) => ({
    page: page.page,
    markdown: page.markdown,
    needsOcr: page.needsOcr,
    ocrReason: page.ocrReason ?? null,
  })),
}
```

- [ ] **Step 4: Run tests and commit**

Run: `cd web && pnpm test -- src/lib/pdf-inspector-adapter.test.ts`  
Expected: adapter tests pass.

```bash
git add web/src/lib/document-types.ts web/src/lib/pdf-inspector-adapter.ts web/src/lib/pdf-inspector-adapter.test.ts
git commit -m "feat: expose rich PDF inspection metadata"
```

### Task 2: Expanded healthcare evidence

**Files:**
- Modify: `web/src/lib/analyze-healthcare-text.ts`
- Modify: `web/src/lib/analyze-healthcare-text.test.ts`

- [ ] **Step 1: Write failing expanded-field tests**

Add a realistic text block containing patient sex/address/phone, payer/group/plan, provider NPI/facility/phone, symptoms/duration/prior treatment, urgency/service date/reference number. Assert values and groups:

```ts
expect(field("Payer")).toMatchObject({ value: "NorthCare", group: "Coverage" })
expect(field("NPI")).toMatchObject({ value: "1234567890", group: "Provider" })
expect(field("Prior treatment").value).toContain("physical therapy")
expect(field("Authorization number").value).toBe("PA-774920")
```

- [ ] **Step 2: Run and confirm the field test fails**

Run: `cd web && pnpm test -- src/lib/analyze-healthcare-text.test.ts`  
Expected: FAIL because these fields do not exist.

- [ ] **Step 3: Implement grouped deterministic patterns**

Replace the six-field table with descriptors shaped as `{ label, group, patterns }`. Keep line-bounded regexes, return `Not detected` with confidence `0`, and attach the first matching zero-indexed source page when page Markdown is supplied.

```ts
{ label: "Payer", group: "Coverage", patterns: [/(?:payer|insurance(?: company)?)\s*[:\-]\s*([^\r\n]{2,80})/i] }
{ label: "NPI", group: "Provider", patterns: [/\bnpi\s*[:#\-]?\s*(\d{10})\b/i] }
{ label: "Prior treatment", group: "Clinical", patterns: [/(?:prior|conservative) treatment\s*[:\-]\s*([^\r\n]{2,120})/i] }
{ label: "Authorization number", group: "Authorization", patterns: [/(?:authorization|reference)(?: number| #)?\s*[:\-]\s*([a-z0-9\-]{4,40})/i] }
```

- [ ] **Step 4: Run tests and commit**

Run: `cd web && pnpm test -- src/lib/analyze-healthcare-text.test.ts`  
Expected: analyzer tests pass.

```bash
git add web/src/lib/analyze-healthcare-text.ts web/src/lib/analyze-healthcare-text.test.ts
git commit -m "feat: expand healthcare evidence extraction"
```

### Task 3: Rich API response

**Files:**
- Modify: `web/src/lib/process-healthcare-document.ts`
- Modify: `web/src/lib/process-healthcare-document.test.ts`
- Modify: `web/src/app/api/documents/process/route.ts`

- [ ] **Step 1: Extend the composition test first**

Assert that the composed result retains page details and full Markdown while forcing review for OCR pages.

```ts
expect(result).toMatchObject({
  status: "review",
  markdown: inspection.markdown,
  pages: inspection.pages,
  pagesWithTables: inspection.pagesWithTables,
})
```

- [ ] **Step 2: Run and confirm failure**

Run: `cd web && pnpm test -- src/lib/process-healthcare-document.test.ts`  
Expected: FAIL because composition currently returns analysis only.

- [ ] **Step 3: Compose the full result**

Pass `inspection.pages` into the analyzer for source-page detection. Return inspection metadata, analysis, merged warnings, and review status from `processHealthcareDocument`. The route adds document ID, filename, and character count only.

```ts
const analysis = analyzeHealthcareText(inspection.markdown ?? "", inspection.pages)
return {
  ...inspection,
  ...analysis,
  status: requiresPdfReview ? "review" : analysis.status,
  warnings: [...inspection.warnings, ...analysis.warnings],
}
```

- [ ] **Step 4: Run tests and commit**

Run: `cd web && pnpm test`  
Expected: all tests pass.

```bash
git add web/src/lib/process-healthcare-document.ts web/src/lib/process-healthcare-document.test.ts web/src/app/api/documents/process/route.ts
git commit -m "feat: return rich document processing results"
```

### Task 4: Safe PDF preview lifecycle

**Files:**
- Create: `web/src/lib/pdf-preview-url.test.ts`
- Create: `web/src/lib/pdf-preview-url.ts`
- Create: `web/src/components/pdf-preview.tsx`

- [ ] **Step 1: Write the failing lifecycle test**

```ts
it("revokes the generated object URL exactly once", () => {
  const revoke = vi.fn()
  const preview = createPdfPreviewUrl(new File(["pdf"], "record.pdf"), {
    createObjectURL: () => "blob:record",
    revokeObjectURL: revoke,
  })
  expect(preview.url).toBe("blob:record")
  preview.dispose()
  preview.dispose()
  expect(revoke).toHaveBeenCalledOnce()
})
```

- [ ] **Step 2: Run and confirm failure**

Run: `cd web && pnpm test -- src/lib/pdf-preview-url.test.ts`  
Expected: FAIL because the helper does not exist.

- [ ] **Step 3: Implement lifecycle and preview component**

`createPdfPreviewUrl` returns `{ url, dispose }` with idempotent disposal. `PdfPreview` renders a bordered `iframe` with `title`, a no-preview empty state, and an external-open link when a blob URL exists.

- [ ] **Step 4: Run tests and commit**

Run: `cd web && pnpm test -- src/lib/pdf-preview-url.test.ts`  
Expected: lifecycle test passes.

```bash
git add web/src/lib/pdf-preview-url.ts web/src/lib/pdf-preview-url.test.ts web/src/components/pdf-preview.tsx
git commit -m "feat: add local PDF preview"
```

### Task 5: Evidence workspace and dashboard composition

**Files:**
- Create: `web/src/components/evidence-workspace.tsx`
- Modify: `web/src/components/document-intelligence.tsx`

- [ ] **Step 1: Build the evidence component against the shared contract**

Render, in this order: document header; six overview metrics; grouped field sections; review findings; page extraction disclosures; raw Markdown disclosure. Use wrap-safe `<pre>` content and show `Not detected` explicitly.

- [ ] **Step 2: Recompose the dashboard**

Keep upload at the top. On successful processing, commit the candidate preview URL and dispose the prior preview. On failure, dispose only the candidate and retain the last successful result and preview. Render `PdfPreview` and `EvidenceWorkspace` in `lg:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.1fr)]`; stack below `lg`.

- [ ] **Step 3: Run complete verification**

```bash
cd web
pnpm test
pnpm lint
pnpm build
```

Expected: all tests pass, lint is clean, and the production build includes all existing routes.

- [ ] **Step 4: Verify live behavior and commit**

Upload a synthetic PDF in the local browser. Confirm preview, rich overview, grouped evidence, page extraction, raw Markdown, no horizontal overflow, Review Center, and Operations.

```bash
git add web/src/components/evidence-workspace.tsx web/src/components/document-intelligence.tsx
git commit -m "feat: build rich document intelligence workspace"
```

### Task 6: Stop before OCR

- [ ] **Step 1: Confirm no Tesseract implementation entered this phase**

Run: `git diff HEAD~5..HEAD -- . | rg -n "tesseract|pdftoppm|child_process"`  
Expected: no runtime integration matches.

- [ ] **Step 2: Present the completed live dashboard for user approval**

Keep the browser on `/dashboard`. Ask the user to approve the rich workspace before creating the separate Tesseract design and implementation plan.
