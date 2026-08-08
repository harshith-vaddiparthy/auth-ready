export type PacketStatus = "ready" | "review" | "incomplete" | "processing"

export type AuthorizationPacket = {
  id: string
  patient: string
  initials: string
  service: string
  payer: string
  due: string
  evidence: number
  readiness: number
  status: PacketStatus
}

export const dashboardNavigation = [
  { title: "Document Intelligence", href: "/dashboard" },
  { title: "Review Center", href: "/review" },
  { title: "Operations", href: "/operations" },
] as const

export const authorizationPackets: AuthorizationPacket[] = [
  { id: "AR-1048", patient: "Maya S.", initials: "MS", service: "Lumbar spine MRI", payer: "NorthCare", due: "Today, 3:30 PM", evidence: 7, readiness: 64, status: "incomplete" },
  { id: "AR-1047", patient: "Daniel P.", initials: "DP", service: "Chest CT with contrast", payer: "Unity Health", due: "Today, 5:00 PM", evidence: 9, readiness: 82, status: "review" },
  { id: "AR-1046", patient: "Elena R.", initials: "ER", service: "Knee MRI", payer: "NorthCare", due: "Tomorrow", evidence: 11, readiness: 100, status: "ready" },
  { id: "AR-1045", patient: "Aaron M.", initials: "AM", service: "Brain MRI", payer: "Horizon Plus", due: "Tomorrow", evidence: 5, readiness: 48, status: "processing" },
  { id: "AR-1044", patient: "Leena K.", initials: "LK", service: "Abdomen CT", payer: "Axis Health", due: "Aug 12", evidence: 8, readiness: 96, status: "ready" },
  { id: "AR-1043", patient: "Noah J.", initials: "NJ", service: "Cervical spine MRI", payer: "Unity Health", due: "Aug 13", evidence: 6, readiness: 78, status: "review" },
]

export const reviewItems = [
  { id: "RV-219", packetId: "AR-1047", patient: "Daniel P.", reason: "Handwritten medication order", detail: "Dosage is below the confidence threshold", source: "Physician order · Page 2", confidence: 58, age: "12 min" },
  { id: "RV-218", packetId: "AR-1043", patient: "Noah J.", reason: "Member ID mismatch", detail: "Referral and insurance card do not match", source: "Insurance card · Page 1", confidence: 76, age: "24 min" },
  { id: "RV-217", packetId: "AR-1048", patient: "Maya S.", reason: "Provider signature unreadable", detail: "A signed clinical order is required", source: "Referral · Page 3", confidence: 43, age: "31 min" },
]

export function getQueueSummary(packets: AuthorizationPacket[]) {
  return packets.reduce(
    (summary, packet) => {
      summary.total += 1
      if (packet.status === "ready") summary.ready += 1
      if (packet.status === "review") summary.needsReview += 1
      if (packet.status === "incomplete") summary.incomplete += 1
      if (packet.status === "processing") summary.processing += 1
      return summary
    },
    { total: 0, ready: 0, needsReview: 0, incomplete: 0, processing: 0 },
  )
}
