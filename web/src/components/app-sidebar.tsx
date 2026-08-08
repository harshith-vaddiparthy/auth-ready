"use client"

import {
  ChartNoAxesColumnIncreasingIcon,
  FileSearchIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
} from "lucide-react"
import { usePathname } from "next/navigation"

import { NavMain } from "@/components/nav-main"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

const navigation = [
  { title: "Document Intelligence", url: "/dashboard", icon: FileSearchIcon },
  { title: "Review Center", url: "/review", icon: ShieldCheckIcon },
  { title: "Operations", url: "/operations", icon: ChartNoAxesColumnIncreasingIcon },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="border-b border-sidebar-border p-3">
        <div className="flex h-11 items-center gap-3 overflow-hidden rounded-lg px-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <StethoscopeIcon className="size-4" />
          </div>
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold tracking-tight">AuthReady</p>
            <p className="truncate text-[11px] text-sidebar-foreground/55">Healthcare document intelligence</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="pt-3">
        <NavMain
          items={navigation.map((item) => ({
            ...item,
            isActive: pathname === item.url,
          }))}
        />
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-xs font-medium">Local workspace</p>
            <p className="text-[11px] text-sidebar-foreground/55">Synthetic data only</p>
          </div>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
