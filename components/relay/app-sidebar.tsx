"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3Icon,
  BookOpenIcon,
  HomeIcon,
  InboxIcon,
  MessageSquareTextIcon,
  PlugIcon,
  SettingsIcon,
  UsersIcon,
  WorkflowIcon,
} from "lucide-react"

import { SidebarAccountSwitcher } from "@/components/relay/account-switcher"
import { WorkspaceMark } from "@/components/relay/logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

type NavItem = {
  href: string
  label: string
  icon: typeof HomeIcon
  badge?: number
}

export function AppSidebar({
  workspaceName,
  agentName,
  agentEmail,
  unsolvedCount,
}: {
  workspaceName: string
  agentName: string
  agentEmail: string
  unsolvedCount: number
}) {
  const pathname = usePathname()

  const workspace: NavItem[] = [
    { href: "/agent/home", label: "Home", icon: HomeIcon },
    {
      href: "/agent/tickets",
      label: "Tickets",
      icon: InboxIcon,
      badge: unsolvedCount,
    },
    { href: "/agent/employees", label: "Employees", icon: UsersIcon },
    { href: "/agent/reports", label: "Reports", icon: BarChart3Icon },
  ]
  const automation: NavItem[] = [
    { href: "/agent/ai-agent", label: "AI agent", icon: MessageSquareTextIcon },
    { href: "/agent/flows", label: "Action Flows", icon: WorkflowIcon },
    { href: "/agent/knowledge", label: "Knowledge", icon: BookOpenIcon },
    { href: "/agent/channels", label: "Channels", icon: PlugIcon },
  ]

  const renderItems = (items: NavItem[]) =>
    items.map((item) => {
      const active =
        pathname === item.href || pathname.startsWith(`${item.href}/`)
      return (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
            <Link href={item.href}>
              <item.icon />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
          {item.badge ? (
            <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
          ) : null}
        </SidebarMenuItem>
      )
    })

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={workspaceName}>
              <Link href="/agent/home">
                <WorkspaceMark className="h-5 shrink-0" />
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-semibold">
                    {workspaceName}
                  </span>
                  <span className="truncate text-xs text-sidebar-foreground/60">
                    Relay · Trial
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(workspace)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">
            Automation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(automation)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {renderItems([
            { href: "/agent/settings", label: "Settings", icon: SettingsIcon },
          ])}
          <SidebarMenuItem>
            <SidebarAccountSwitcher
              agentName={agentName}
              agentEmail={agentEmail}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
