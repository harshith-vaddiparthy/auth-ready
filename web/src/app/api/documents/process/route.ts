import { randomUUID } from "node:crypto"

import { NextResponse } from "next/server"

import { inspectPdf } from "@/lib/pdf-inspector-adapter"
import { processHealthcareDocument } from "@/lib/process-healthcare-document"

export const runtime = "nodejs"

const MAX_FILE_SIZE = 15 * 1024 * 1024

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? ""
    if (!contentType.startsWith("multipart/form-data")) {
      return NextResponse.json({ error: "A PDF file is required." }, { status: 400 })
    }

    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A PDF file is required." }, { status: 400 })
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    if (!isPdf) {
      return NextResponse.json({ error: "Only PDF documents are supported in this MVP." }, { status: 415 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "The PDF must be smaller than 15 MB." }, { status: 413 })
    }

    const bytes = new Uint8Array(await file.arrayBuffer())
    const inspection = inspectPdf(bytes)
    const analysis = processHealthcareDocument(inspection)

    return NextResponse.json({
      documentId: `DOC-${randomUUID().slice(0, 8).toUpperCase()}`,
      fileName: file.name,
      pages: inspection.pageCount,
      textCharacters: inspection.markdown?.length ?? 0,
      engine: inspection.engine,
      pdfType: inspection.pdfType,
      classificationConfidence: inspection.classificationConfidence,
      pagesNeedingOcr: inspection.pagesNeedingOcr,
      ...analysis,
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message.toLowerCase() : ""
    if (detail.includes("encrypted") || detail.includes("password")) {
      return NextResponse.json(
        { error: "Password-protected PDFs are not supported." },
        { status: 422 },
      )
    }

    return NextResponse.json(
      { error: "This PDF could not be read. It may be damaged, encrypted, or unsupported." },
      { status: 422 },
    )
  }
}
