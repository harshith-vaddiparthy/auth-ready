# AuthReady MVP Design

**Status:** Approved product direction; awaiting written-spec review  
**Date:** 2026-08-08  
**Project location:** `/Users/harshith-macbook-pro-m3/Desktop/auth ready`

## 1. Product in one sentence

AuthReady helps outpatient imaging-center staff identify incomplete, conflicting, scanned, or unreadable evidence in prior-authorization packets before staff submit those packets through their existing payer workflow.

The MVP uses synthetic data only. It supports administrative document readiness; it does not diagnose patients, determine medical necessity, predict payer approval, prescribe medication, or submit authorization requests.

## 2. First customer, user, and scenario

- **First customer:** an independent outpatient imaging center.
- **First user:** a prior-authorization coordinator.
- **First procedure:** an MRI authorization packet.
- **First inputs:** synthetic PDFs containing an order/referral, clinical note, insurance details, prior test report, payer form, and optionally a handwritten prescription or note.
- **Core outcome:** the coordinator sees whether the packet is `Ready`, `Needs review`, or `Incomplete`, with every finding linked to its original file and page.

Example: a packet contains a readable referral and clinical note, but the prior test report is absent, the provider signature is unreadable, and the member identifier differs between two documents. AuthReady surfaces those three issues and gives the coordinator the source evidence needed to verify them.

## 3. Product boundaries

### Included in the MVP

- Synthetic and de-identified demonstration files only.
- PDF and common image uploads.
- Durable packet-processing status.
- Native PDF extraction.
- Selective OCR for scanned pages.
- A manual-review queue for handwriting, low-confidence OCR, missing evidence, and conflicts.
- Source file and page citations for all findings.
- Six to eight deterministic administrative readiness checks.
- A replaceable OCR-engine interface.
- A polished, responsive dashboard built visibly in phases.

### Explicitly excluded

- Live protected health information.
- Claims of HIPAA compliance or production healthcare readiness.
- Automatic clinical decisions.
- Automatic acceptance of handwritten medication, strength, dose, route, frequency, or duration.
- Payer submission, EHR integration, FHIR, or HL7.
- Custom OCR model training or fine-tuning.
- Kubernetes, microservices, vector databases, RAG, or multi-tenant billing.
- A production GPU deployment in the first release.

## 4. Visual-first delivery sequence

The user must see a working interface before backend integration begins.

### Phase 0 — Approved specification

- Review and approve this document.
- Produce a short implementation plan.

### Phase 1 — Visible dashboard baseline

1. Create the Next.js application inside the existing `auth ready` folder without deleting this specification.
2. Install the requested shadcn dashboard:

   ```bash
   pnpm dlx shadcn@latest add sidebar-07
   ```

3. Apply the requested Tangerine theme:

   ```bash
   pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/tangerine.json
   ```

4. Start the local development server.
5. Verify the page loads in a real browser.
6. Give the user the local URL immediately, before deeper customization.

If the shadcn command requires an existing Next.js/shadcn project, create the smallest compatible Next.js TypeScript application first, initialize shadcn, and then run the two user-provided commands in the stated order: dashboard first, theme second.

### Phase 2 — AuthReady interface

- Replace generic dashboard copy and navigation with the AuthReady domain.
- Build the authorization queue, packet summary, readiness badges, issue counts, and packet-detail review screen.
- Use realistic synthetic data.
- Show visible progress after each meaningful UI slice.
- Keep the interface usable on common desktop widths and a narrow viewport.

### Phase 3 — Frontend workflow

- Add upload, processing, review, correction, and readiness states using typed mock data.
- Make the full workflow navigable before connecting the backend.
- Add empty, loading, error, and completed states.

### Phase 4 — Backend foundation

- Add the FastAPI service, PostgreSQL schema, storage abstraction, and durable job worker.
- Connect the already-approved frontend workflow to real endpoints incrementally.
- Preserve frontend behavior while replacing mock data.

### Phase 5 — Document pipeline

- Add PDF classification and native extraction.
- Add printed-page OCR.
- Normalize all output into one page-aware schema.
- Convert low-confidence and handwritten pages into human-review tasks.
- Keep advanced OCR adapters disabled by default.

### Phase 6 — End-to-end verification

- Process a synthetic mixed packet.
- Verify source citations.
- Correct a review item.
- Recompute readiness.
- Confirm the final state survives a page reload.

## 5. Lightweight technical architecture

### Frontend

- Next.js with the App Router.
- TypeScript.
- shadcn/ui using the `sidebar-07` dashboard.
- Tangerine theme from TweakCN.
- Tailwind CSS as configured by shadcn.
- TanStack Query when server state is introduced.
- Zod for frontend validation and contract parsing.

### Backend

- Python 3.12.
- FastAPI for typed HTTP endpoints.
- Pydantic for input/output schemas.
- SQLAlchemy and Alembic for persistence and migrations.
- PostgreSQL for packets, documents, pages, findings, reviews, and durable jobs.
- A database-backed worker loop so the MVP does not require Redis.

### File storage

- A storage interface.
- Local filesystem implementation for the synthetic MVP.
- An S3-compatible implementation can be added later without changing domain logic.

### Document-processing tools

- **PDF Inspector:** fast PDF classification, native-text extraction, tables, positioned text, and per-page OCR routing.
- **Tesseract:** straightforward printed scanned pages only.
- **AnyDoc:** optional adapter for non-PDF office formats; not required for the first PDF/image-only slice.
- **Chandra 2:** optional assisted-handwriting adapter behind configuration; not required for core operation.
- **Baidu Unlimited OCR:** optional comparison adapter behind the same interface; not required for core operation.
- **Marker and Lift:** excluded from the initial runtime because they overlap the selected pipeline or are unnecessarily heavy for the MVP.

## 6. Repository shape

```text
auth ready/
├── web/                         # Next.js dashboard
├── backend/                     # FastAPI, worker, database, document pipeline
│   ├── authready/
│   │   ├── api/
│   │   ├── domain/
│   │   ├── pipeline/
│   │   │   ├── routing/
│   │   │   ├── engines/
│   │   │   └── normalization/
│   │   ├── rules/
│   │   ├── storage/
│   │   └── worker/
│   └── tests/
├── contracts/                   # Versioned JSON Schemas and examples
├── fixtures/                    # Synthetic packets and expected findings
├── docs/
├── infra/
└── docker-compose.yml
```

The frontend and backend remain separate packages in one understandable repository. No monorepo framework is required.

## 7. Canonical data model

The minimum entities are:

- **Packet:** procedure, payer, synthetic patient label, status, timestamps.
- **Document:** packet, filename, media type, storage key, page count.
- **Page:** document, page number, classification, processing engine, status.
- **TextBlock:** page, text, bounding box, confidence, engine, raw metadata.
- **Finding:** packet, readiness rule, severity, status, explanation, source citations.
- **ReviewTask:** page or finding, reason, proposed value, corrected value, reviewer status.
- **ProcessingJob:** job type, state, attempts, error details, timestamps.

Every extracted value or finding must retain provenance: document ID, page number, engine, and confidence when available.

## 8. Replaceable OCR contract

Every OCR adapter implements one stable application-level contract:

```python
class OcrEngine(Protocol):
    name: str

    def is_available(self) -> bool: ...

    def extract_page(self, image: PageImage) -> OcrPageResult: ...
```

`OcrPageResult` contains:

- engine name and version;
- page dimensions;
- ordered text blocks;
- bounding boxes;
- block or page confidence when available;
- warnings and raw diagnostic metadata;
- no healthcare-specific interpretation.

The pipeline—not the engine—decides whether output is accepted, escalated to manual review, or rejected. The UI and domain rules never import a vendor-specific model SDK directly.

Default routing:

1. PDF Inspector extracts usable native text.
2. Tesseract handles simple printed scans.
3. Handwriting, empty output, or low-quality output becomes a manual-review task.
4. Chandra or Unlimited OCR may propose a transcription only when explicitly enabled.
5. Handwritten medication fields always require human confirmation.

## 9. Initial readiness rules

The first MRI packet template checks:

1. order/referral is present;
2. recent clinical note is present;
3. prior test report is present when required by the configured synthetic template;
4. referring provider identity is present;
5. provider signature is present and readable enough for human verification;
6. requested procedure is present and consistent;
7. payer/member identifier is present and consistent across documents;
8. unreadable or handwritten evidence has been reviewed.

Rules report document readiness, not medical necessity. The MVP uses a fixed synthetic checklist rather than claiming comprehensive payer-policy coverage.

## 10. Dashboard information architecture

### Primary navigation

- Authorization queue.
- Needs review.
- Ready packets.
- Checklist templates.
- Operations analytics.

### Queue view

- Packet/patient label.
- Requested service.
- Payer.
- File and page count.
- Processing state.
- Readiness state.
- Count of missing, conflicting, and unreadable items.

### Packet detail

- Readiness summary.
- Required-document checklist.
- Findings and conflicts.
- Original document/page viewer.
- Extracted text or proposed transcription.
- Confirm/correct/reject actions.
- Processing history and provenance.

## 11. Error handling

- Upload validation rejects unsupported or oversized files with a clear reason.
- Processing jobs are idempotent and have bounded retries.
- A page failure does not discard successful pages.
- Engine unavailability falls back to manual review.
- Raw OCR output is preserved for diagnostics but is never silently promoted to a verified field.
- User-facing errors explain the next action without exposing stack traces.
- A failed readiness rule is distinguishable from a rule that could not be evaluated.

## 12. Testing and verification

### Frontend

- Vitest for state transformations and key components.
- Playwright for upload-to-review and review-to-readiness browser journeys.
- Desktop and narrow-viewport visual checks.

### Backend

- Pytest unit tests for routing, normalization, rules, storage, and job retries.
- Adapter contract tests using deterministic fixtures.
- API integration tests against a test database.

### Document fixtures

- Native-text PDF.
- Printed scanned PDF.
- Mixed native/scanned PDF.
- Rotated or poor-quality scan.
- Synthetic handwritten prescription.
- Conflicting member IDs.
- Missing required document.

No OCR engine is judged only by a polished sample. Evaluation records field accuracy, false-confidence errors, reviewer corrections, and review time.

## 13. Security boundary

The MVP uses synthetic data and must say so in the interface. Even so:

- files stay local by default;
- secrets stay out of the repository;
- filenames and logs avoid unnecessary patient-like identifiers;
- upload paths are generated by the application;
- file type and size are validated;
- the architecture does not claim HIPAA compliance.

Before real PHI, the project requires a separate security/compliance design covering BAAs, encryption, access control, audit logs, retention, deletion, backups, incident response, vendor review, and threat modeling.

## 14. Risks and responses

| Risk | Response |
|---|---|
| Dashboard work expands before a usable page appears | Launch the stock sidebar dashboard first and show its URL immediately. |
| OCR consumes the project | Make manual review the default and advanced OCR optional. |
| Handwriting output looks convincing but is wrong | Never auto-verify handwritten medication fields; display the original crop beside every proposal. |
| Too many document libraries overlap | Keep PDF Inspector and Tesseract core; defer Marker/Lift and make AnyDoc optional. |
| Datalab model licensing conflicts with commercialization | Do not make Chandra mandatory; obtain written licensing clarity before commercial enablement. |
| Baidu custom model code introduces supply-chain risk | Pin an exact Hugging Face revision and audit remote code before enabling the adapter. |
| Backend work becomes invisible | Integrate one endpoint at a time into an already-visible frontend workflow. |
| Prototype is mistaken for production healthcare software | Show synthetic-data labels and preserve the explicit administrative-support boundary. |

## 15. Definition of done

The MVP is complete when:

1. The requested shadcn dashboard and Tangerine theme run locally.
2. The user can open the local URL and see an AuthReady interface.
3. A synthetic mixed packet can be uploaded and processed durably.
4. Native and printed scanned pages follow different extraction routes.
5. A handwritten prescription becomes a review task without requiring an advanced model.
6. A reviewer can inspect the source page, correct a value, and confirm the task.
7. The readiness status recomputes and persists after reload.
8. Every finding links to its source file and page.
9. Automated tests cover the primary end-to-end path and OCR adapter contract.
10. Chandra and Unlimited OCR can be added or removed without changing the dashboard or domain model.

## 16. Internal build directive

Use the following directive throughout implementation:

> Build AuthReady as a visual-first, lightweight, synthetic-data MVP for outpatient imaging-center prior-authorization packet readiness. Preserve this specification. First scaffold the smallest compatible Next.js TypeScript application in `web/`, install shadcn `sidebar-07`, apply the Tangerine TweakCN theme, run the development server, verify it in a browser, and immediately give the user the local URL. Then customize the dashboard in small visible slices using realistic synthetic packet data. Complete the navigable frontend workflow before backend integration. Add a FastAPI/PostgreSQL backend incrementally without redesigning approved UI. Use PDF Inspector for routing/native extraction and Tesseract for printed scans. Treat handwriting and low-confidence output as human-review work by default. Hide Chandra and Baidu Unlimited OCR behind a replaceable adapter contract and feature flags; do not spend the MVP schedule training or operating advanced OCR. Keep source-page provenance for every result, fail safely, test each phase, and never claim HIPAA compliance or automatic clinical decision-making.

