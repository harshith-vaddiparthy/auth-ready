import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { PdfPreview } from "./pdf-preview"

describe("PdfPreview", () => {
  it("uses an in-page canvas instead of a native PDF frame", () => {
    const html = renderToStaticMarkup(
      <PdfPreview url="blob:http://localhost/example" fileName="example.pdf" />,
    )

    expect(html).toContain("<canvas")
    expect(html).not.toContain("<iframe")
  })
})
