import { AuthReadyShell } from "@/components/authready-shell"
import { DocumentIntelligence } from "@/components/document-intelligence"

export default function DashboardPage() {
  return (
    <AuthReadyShell
      title="Document Intelligence"
      description="Extract, validate, and prepare healthcare authorization evidence"
      actions={<span className="rounded-full border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Synthetic workspace</span>}
    >
      <DocumentIntelligence />
    </AuthReadyShell>
  )
}
