# AuthReady PDF Inspector Adapter Design

**Status:** Approved integration direction; awaiting written-spec review  
**Date:** 2026-08-08  
**Scope:** Replace the current `unpdf` extraction path with Firecrawl PDF Inspector only.

## 1. Goal

AuthReady will use Firecrawl PDF Inspector as its single PDF classification and native-text extraction engine. The integration must distinguish text-based, scanned, image-based, and mixed PDFs; extract structured Markdown when native text is usable; and route pages that need OCR into the existing human-review state.

This phase does not add Tesseract, AnyDoc, Baidu Unlimited OCR, a job queue, or a separate backend service.

## 2. Why an adapter

An adapter is a small translation layer between a third-party library and the application. AuthReady will call one application-owned function instead of importing PDF Inspector throughout the API and healthcare logic.

The adapter protects the rest of the product from library-specific field names and APIs. A future OCR engine can consume the adapter's `pagesNeedingOcr` output without requiring changes to the upload page or healthcare field extractor.

## 3. Approaches considered

### A. Import PDF Inspector directly in the upload route

This is the fewest lines of code, but it couples HTTP handling, PDF parsing, and healthcare interpretation. Testing and future engine replacement become harder.

### B. Thin in-process adapter — selected

Add a focused TypeScript module that accepts PDF bytes and returns a stable AuthReady result. This keeps the MVP lightweight while isolating the native dependency.

### C. Separate document-processing service

This gives stronger process isolation but adds deployment, networking, and observability work that is unnecessary for the local MVP.

## 4. Processing flow

```text
PDF upload
  -> validate file type and size
  -> PDF Inspector adapter
       -> classify PDF and pages
       -> extract native Markdown when available
       -> normalize output into AuthReady fields
  -> healthcare field extraction
  -> response to dashboard
```

Routing rules:

- `TextBased`: analyze the extracted Markdown and return normal confidence results.
- `Mixed`: analyze available native text, list the pages needing OCR, and require review.
- `Scanned` or `ImageBased`: return an OCR-required review state without pretending text was extracted.
- Broken encoding, empty extraction, encrypted input, or parser failure: return a clear review/error response with no fabricated fields.

## 5. Adapter contract

The application-owned result will contain:

```ts
type PdfInspectionResult = {
  engine: "firecrawl-pdf-inspector"
  pdfType: "TextBased" | "Scanned" | "ImageBased" | "Mixed"
  pageCount: number
  classificationConfidence: number
  pagesNeedingOcr: number[]
  markdown: string | null
  warnings: string[]
}
```

The HTTP response will keep the fields already consumed by the dashboard and add `engine`, `pdfType`, `classificationConfidence`, and `pagesNeedingOcr`. The dashboard will show the detected PDF type so the integration is visibly verifiable.

## 6. Files and dependencies

- Add `@firecrawl/pdf-inspector` to `web/package.json`.
- Remove `unpdf` after the adapter is verified, avoiding two PDF parsers in the runtime.
- Add `web/src/lib/pdf-inspector-adapter.ts` for the integration boundary.
- Update `web/src/app/api/documents/process/route.ts` to call the adapter.
- Update `web/src/components/document-intelligence.tsx` to display the engine result and OCR-needed pages.
- Configure the native Node package in `web/next.config.ts` only if required by the verified Next.js build.

## 7. Error handling and safety

- Unsupported, oversized, damaged, and encrypted PDFs receive distinct user-safe messages where PDF Inspector exposes the distinction.
- Native package load failures are reported as processing-unavailable errors, not as malformed documents.
- Scanned pages never receive invented text or healthcare fields.
- No uploaded content is logged.
- This remains a synthetic-data MVP and makes no HIPAA compliance claim.

## 8. Verification

- Unit-test normalization for text-based, mixed, and scanned classifications.
- Verify the API rejects missing and non-PDF uploads.
- Verify a text PDF returns extracted content and classification metadata.
- Verify a scan-like PDF returns an OCR-required review result.
- Run tests, lint, TypeScript production build, and a browser check of all three routes.

## 9. Done state

The change is complete when PDF Inspector is the only PDF parsing dependency, the live upload endpoint uses the adapter, the first page visibly reports PDF classification, scanned/mixed pages are routed honestly to review, and the existing three-page dashboard still builds and runs locally.
