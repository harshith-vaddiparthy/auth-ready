# AuthReady

AuthReady is a healthcare document-intelligence prototype for prior-authorization teams. It turns uploaded PDF packets into structured, reviewable evidence so staff can spot missing fields, unreadable pages, and information that still needs human confirmation before submission.

> [!IMPORTANT]
> AuthReady is an early-stage demonstration built for synthetic or de-identified documents. It is not HIPAA-compliant production software, does not make clinical decisions, and must not be used with live protected health information (PHI).

## What the MVP does

- Presents a responsive authorization operations dashboard.
- Accepts PDF uploads up to 15 MB.
- Uses [`@firecrawl/pdf-inspector`](https://www.npmjs.com/package/@firecrawl/pdf-inspector) to classify PDFs and extract native text.
- Identifies scanned, image-based, and mixed PDFs that need OCR or visual review.
- Extracts six common administrative fields with deterministic rules:
  - patient name;
  - date of birth;
  - member ID;
  - requested service;
  - ordering provider;
  - diagnosis.
- Produces a readiness status, confidence score, summary, and review warnings.
- Includes synthetic authorization-queue, review-center, and operations views.

## Current scope

| Available now | Not implemented yet |
| --- | --- |
| Local PDF inspection and native-text extraction | OCR execution for scanned pages |
| Deterministic field extraction | Persistent database or file storage |
| PDF-type and OCR-required indicators | User authentication and role-based access |
| Synthetic dashboard and review data | EHR, payer, FHIR, or HL7 integrations |
| Unit tests, linting, and production build | Production PHI/HIPAA controls |

The product is intentionally a human-review aid. It does not determine medical necessity, predict payer approval, diagnose patients, or submit authorization requests.

## How it works

```mermaid
flowchart LR
  Upload["Upload PDF"] --> Validate["Validate type and size"]
  Validate --> Inspect["Classify PDF and extract native text"]
  Inspect --> Analyze["Extract administrative fields"]
  Inspect --> OCR["Flag pages that need OCR"]
  Analyze --> Review["Calculate readiness and warnings"]
  OCR --> Review
  Review --> UI["Show evidence for human review"]
```

The current API processes an uploaded file in server memory and returns its analysis directly. The application does not intentionally persist uploaded documents.

## Tech stack

- [Next.js 16](https://nextjs.org/) App Router
- [React 19](https://react.dev/) and TypeScript
- [Tailwind CSS 4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) and Base UI components
- [Firecrawl PDF Inspector](https://github.com/firecrawl/pdf-inspector)
- [Vitest](https://vitest.dev/) for unit tests
- ESLint for static analysis
- pnpm for dependency management

## Run locally

### Requirements

- Node.js 22 or newer
- pnpm 10.15.0 or a compatible pnpm 10 release

### Setup

```bash
git clone https://github.com/harshith-vaddiparthy/auth-ready.git
cd auth-ready/web
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The home route redirects to the document-intelligence dashboard.

No environment variables or external API credentials are required for the current MVP.

## Available commands

Run these commands from the `web` directory:

```bash
pnpm dev      # start the development server
pnpm test     # run the unit test suite once
pnpm lint     # run ESLint
pnpm build    # create a production build
pnpm start    # serve the production build
```

## Application routes

| Route | Purpose |
| --- | --- |
| `/dashboard` | Upload a PDF and review extracted evidence |
| `/review` | View synthetic items requiring human review |
| `/operations` | View synthetic operational metrics |
| `/api/documents/process` | Process a multipart PDF upload |

## Repository structure

```text
.
├── docs/
│   └── superpowers/       # product specifications and implementation plans
├── web/
│   ├── public/            # static assets
│   ├── src/app/           # routes and PDF-processing API
│   ├── src/components/    # dashboard and reusable UI components
│   ├── src/hooks/         # client-side hooks
│   └── src/lib/           # PDF inspection, analysis, data, and tests
└── README.md
```

## PDF-processing behavior

1. The API accepts `multipart/form-data` with a `file` field.
2. It rejects non-PDF uploads and files larger than 15 MB.
3. PDF Inspector classifies the document, extracts available native text, and reports pages that need OCR.
4. AuthReady applies deterministic patterns to the extracted text.
5. Any missing fields, scanned pages, encoding issues, or low-information results are surfaced as review warnings.

Password-protected, damaged, and unsupported PDFs return a readable `422` error instead of a partial result.

## Verification

The current codebase is verified with:

- 10 passing unit tests across 5 test files;
- a clean ESLint run;
- a successful optimized Next.js production build; and
- a history-aware secret scan before public release.

## Responsible use

Only synthetic or properly de-identified documents should be used with this prototype. Before any real healthcare deployment, the system would need a formal security and privacy review, authentication, access controls, audit logging, encrypted persistent storage, retention policies, a threat model, and validated compliance controls.
