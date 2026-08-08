type ObjectUrlApi = {
  createObjectURL(value: Blob): string
  revokeObjectURL(url: string): void
}

export function createPdfPreviewUrl(file: Blob, api: ObjectUrlApi = URL) {
  const url = api.createObjectURL(file)
  let disposed = false

  return {
    url,
    dispose() {
      if (disposed) return
      disposed = true
      api.revokeObjectURL(url)
    },
  }
}
