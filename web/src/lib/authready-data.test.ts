import { describe, expect, it } from "vitest"

import {
  authorizationPackets,
  dashboardNavigation,
  getQueueSummary,
  reviewItems,
} from "./authready-data"

describe("AuthReady product data", () => {
  it("keeps the product navigation focused on exactly three pages", () => {
    expect(dashboardNavigation.map(({ title, href }) => ({ title, href }))).toEqual([
      { title: "Document Intelligence", href: "/dashboard" },
      { title: "Review Center", href: "/review" },
      { title: "Operations", href: "/operations" },
    ])
  })

  it("derives the authorization queue summary from the packet data", () => {
    expect(getQueueSummary(authorizationPackets)).toEqual({
      total: 6,
      ready: 2,
      needsReview: 2,
      incomplete: 1,
      processing: 1,
    })
  })

  it("provides realistic human-review work for the MVP", () => {
    expect(reviewItems).toHaveLength(3)
    expect(reviewItems.map((item) => item.reason)).toContain(
      "Handwritten medication order",
    )
  })
})
