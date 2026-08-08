import { randomUUID } from "node:crypto"

import { NextResponse } from "next/server"
import { extractText, getDocumentProxy } from "unpdf"

import { analyzeHealthcareText } from "@/lib/analyze-healthcare-text"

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
    const pdf = await getDocumentProxy(bytes)
    const extracted = await extractText(pdf, { mergePages: true })
    const text = Array.isArray(extracted.text) ? extracted.text.join("\n") : extracted.text
    const analysis = analyzeHealthcareText(text)

    return NextResponse.json({
      documentId: `DOC-${randomUUID().slice(0, 8).toUpperCase()}`,
      fileName: file.name,
      pages: extracted.totalPages,
      textCharacters: text.length,
      ...analysis,
    })
  } catch {
    return NextResponse.json(
      { error: "This PDF could not be read. It may be damaged, encrypted, or unsupported." },
      { status: 422 },
    )
  }
}
