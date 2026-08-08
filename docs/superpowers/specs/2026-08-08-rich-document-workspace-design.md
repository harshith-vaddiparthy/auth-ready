# Rich Document Workspace Design

**Status:** Approved product direction; awaiting written-spec review  
**Date:** 2026-08-08  
**Route:** `/dashboard`  
**Scope:** Expand the existing PDF experience before adding Tesseract OCR.

## 1. Goal

After a user uploads a PDF, the first page must become a high-information document workspace. It must show the actual uploaded PDF beside substantially richer extracted evidence without opening another route.

## 2. Product boundaries

Included:

- local in-browser preview of the uploaded PDF;
- compact upload/replace-document action;
- document identity, classification, processing, and layout metadata;
- expanded healthcare and authorization fields;
- grouped review findings and confidence indicators;
- page-by-page extracted content;
- full extracted Markdown for inspection;
- the existing authorization queue below the active document workspace.

Excluded from this phase:

- Tesseract or any other OCR execution;
- persistence of uploaded files or results;
- a new route or separate document-detail page;
- authentication, database storage, EHR/payer integration, or production PHI use.

Tesseract begins only after the user visually approves this completed phase.

## 3. Selected layout

The current large upload card becomes a compact document toolbar after selection. The active document area uses a responsive split layout:

- **Left pane:** a real PDF preview using a browser object URL, with filename and page count.
- **Right pane:** a vertically structured evidence workspace containing summary, metadata, extracted fields, findings, page text, and raw Markdown.
- **Narrow screens:** preview and evidence stack vertically.
- **Below both panes:** the existing authorization queue remains unchanged.

Tabs are not the primary navigation because they hide information. Sections may use native disclosure controls for long per-page or raw-text content, but the most important evidence remains visible without interaction.

## 4. Information shown

### Document overview

- filename and document ID;
- page count and text-character count;
- PDF type and classification confidence;
- processing engine and processing duration;
- document title when available;
- complex-layout, table, column, and encoding indicators;
- pages needing OCR.

### Extracted healthcare evidence

Fields are grouped so users can scan them quickly:

- **Patient:** name, date of birth, sex, address, phone;
- **Coverage:** payer, member ID, group ID, plan;
- **Provider:** ordering provider, NPI, facility, provider phone;
- **Clinical:** requested service, diagnosis/ICD code, symptoms/indication, symptom duration, prior treatment;
- **Authorization:** urgency, service date, authorization/reference number.

Fields not confidently detected display `Not detected`; they are not fabricated. Each field keeps a confidence value and source page when PDF Inspector provides page-level evidence.

### Detailed extraction

- per-page Markdown/text;
- page-level `needsOcr` and OCR reason;
- detected table and multi-column page numbers;
- full normalized Markdown returned by PDF Inspector;
- all review warnings and missing-field findings.

## 5. Data flow

```text
User selects PDF
  -> browser creates temporary object URL for preview
  -> existing multipart upload endpoint receives bytes
  -> PDF Inspector classifies and extracts full + per-page Markdown
  -> adapter normalizes metadata and page details
  -> healthcare analyzer extracts expanded grouped fields
  -> API returns one rich result contract
  -> dashboard renders preview and evidence side by side
```

The browser revokes the old object URL when a new file is selected or the component unmounts. The server does not intentionally persist the PDF.

## 6. Code boundaries

- `pdf-inspector-adapter.ts` owns PDF Inspector calls and normalization.
- `analyze-healthcare-text.ts` owns deterministic healthcare field extraction.
- A shared document-result type defines the API/client contract.
- A PDF preview component owns object-URL presentation and empty state.
- An evidence workspace component owns overview, grouped fields, page extraction, and raw text.
- `document-intelligence.tsx` coordinates file selection, upload state, and the page layout.

The current oversized component should be split only along these responsibilities; unrelated UI refactoring is excluded.

## 7. Error handling

- Preview creation failure does not block backend processing.
- A failed upload retains the prior successful result and shows a clear error.
- Empty or scanned pages remain visible as OCR-required pages.
- Long extracted text is contained and wrap-safe.
- Unsupported, oversized, encrypted, and malformed PDFs retain the current safe API responses.
- No PDF bytes or extracted healthcare content are written to application logs.

## 8. Verification

- Adapter tests cover per-page metadata normalization and page-index conversion.
- Analyzer tests cover the expanded healthcare fields and missing-field behavior.
- Object-URL lifecycle logic is testable independently from the visual component.
- Existing API validation tests remain green.
- Tests, lint, and production build pass.
- Browser verification confirms the PDF preview, rich evidence sections, responsive width, Review Center, and Operations pages.

## 9. Done state

This phase is complete when an uploaded PDF is visibly previewed on `/dashboard`, the first page shows the expanded overview and evidence contract, page-level and raw extraction are inspectable, existing routes remain healthy, and no Tesseract code has been added.
