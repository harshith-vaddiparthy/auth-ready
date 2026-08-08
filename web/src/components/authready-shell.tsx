import type { ReactNode } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

export function AuthReadyShell({
  title,
  description,
  children,
  actions,
}: {
  title: string
  description: string
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-[#f8f8f7]">
        <header className="sticky top-0 z-20 flex min-h-16 shrink-0 items-center justify-between border-b bg-background/90 px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="data-vertical:h-5" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight md:text-base">{title}</h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{description}</p>
            </div>
          </div>
          <div className="ml-4 flex shrink-0 items-center gap-2">{actions}</div>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
