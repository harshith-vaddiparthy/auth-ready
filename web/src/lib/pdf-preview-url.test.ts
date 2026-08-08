import { describe, expect, it, vi } from "vitest"

import { createPdfPreviewUrl } from "./pdf-preview-url"

describe("createPdfPreviewUrl", () => {
  it("revokes the generated object URL exactly once", () => {
    const revokeObjectURL = vi.fn()
    const preview = createPdfPreviewUrl(new File(["pdf"], "record.pdf"), {
      createObjectURL: () => "blob:record",
      revokeObjectURL,
    })

    expect(preview.url).toBe("blob:record")
    preview.dispose()
    preview.dispose()
    expect(revokeObjectURL).toHaveBeenCalledOnce()
  })
})
