"use client"

import { useEffect, useState, useSyncExternalStore, useTransition } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BarChart3Icon,
  BellIcon,
  BookOpenIcon,
  Building2Icon,
  ChevronDownIcon,
  EyeIcon,
  HomeIcon,
  InboxIcon,
  MenuIcon,
  MessageSquareTextIcon,
  PanelLeftCloseIcon,
  PanelLeftIcon,
  PanelLeftOpenIcon,
  PanelTopIcon,
  CheckIcon,
  PhoneIcon,
  PlugIcon,
  PlusIcon,
  ReplyIcon,
  RocketIcon,
  SearchIcon,
  SettingsIcon,
  TicketIcon,
  UserPlusIcon,
  UsersIcon,
  WorkflowIcon,
} from "lucide-react"

import { searchWorkspace, type GlobalSearchResults } from "@/app/agent/actions"
import { CompactAccountSwitcher } from "@/components/relay/account-switcher"
import { WorkspaceMark } from "@/components/relay/logo"
import {
  PreviewStateToggle,
  type PreviewMode,
} from "@/components/relay/preview-state-toggle"
import { SetupChecklist } from "@/components/relay/setup-checklist"
import { SetupComplete } from "@/components/relay/setup-complete"
import { TrialBanner } from "@/components/relay/trial-banner"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ChecklistItem } from "@/lib/activation"
import { timeAgo } from "@/lib/format"
import { cn } from "@/lib/utils"

type RecentUpdate = {
  id: string
  ticketNumber: number
  subject: string
  body: string
  createdAt: Date
}

type RailNavItem = {
  href: string
  label: string
  icon: typeof HomeIcon
  badge?: number
}

export type ShellLayout = "sidebar" | "rail" | "topbar"

export const LAYOUT_OPTIONS: {
  value: ShellLayout
  label: string
  description: string
  icon: typeof HomeIcon
}[] = [
  {
    value: "sidebar",
    label: "Sidebar",
    description: "Named menu on the left. Easiest to learn.",
    icon: PanelLeftIcon,
  },
  {
    value: "rail",
    label: "Compact rail",
    description: "Icons only. More room for tickets.",
    icon: PanelLeftCloseIcon,
  },
  {
    value: "topbar",
    label: "Top navigation",
    description: "Tabs across the top. Full-width pages.",
    icon: PanelTopIcon,
  },
]

const LAYOUT_KEY = "relay:layout"
const layoutListeners = new Set<() => void>()
export function subscribeLayout(cb: () => void) {
  layoutListeners.add(cb)
  window.addEventListener("storage", cb)
  return () => {
    layoutListeners.delete(cb)
    window.removeEventListener("storage", cb)
  }
}
export function readLayout(): ShellLayout {
  const stored = window.localStorage.getItem(LAYOUT_KEY)
  if (stored === "sidebar" || stored === "rail" || stored === "topbar") {
    return stored
  }
  // Respect the older collapse preference.
  return window.localStorage.getItem("relay:nav-expanded") === "0"
    ? "rail"
    : "sidebar"
}
export function writeLayout(layout: ShellLayout) {
  window.localStorage.setItem(LAYOUT_KEY, layout)
  layoutListeners.forEach((cb) => cb())
}

export function AgentShell({
  workspaceName,
  agentName,
  agentEmail,
  unsolvedCount,
  trialEndsAt,
  plan,
  previewState,
  activation,
  recentUpdates,
  children,
}: {
  workspaceName: string
  agentName: string
  agentEmail: string
  unsolvedCount: number
  trialEndsAt: Date
  plan: "TRIAL" | "TEAM" | "ENTERPRISE"
  previewState: PreviewMode
  activation: {
    items: ChecklistItem[]
    completed: number
    total: number
    percent: number
  }
  recentUpdates: RecentUpdate[]
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const layout = useSyncExternalStore(
    subscribeLayout,
    readLayout,
    (): ShellLayout => "sidebar"
  )
  const navExpanded = layout === "sidebar"
  const toggleNav = () => writeLayout(navExpanded ? "rail" : "sidebar")
  const allNav = (): RailNavItem[] => [
    ...primaryRail,
    ...automationRail,
    ...footerRail,
  ]
  const [launchpadOpen, setLaunchpadOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [results, setResults] = useState<GlobalSearchResults | null>(null)
  const [, startSearch] = useTransition()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    if (!searchOpen) return
    const handle = setTimeout(() => {
      startSearch(async () => {
        const res = await searchWorkspace(searchQuery)
        setResults(res)
      })
    }, 120)
    return () => clearTimeout(handle)
  }, [searchOpen, searchQuery])

  const primaryRail: RailNavItem[] = [
    { href: "/agent/home", label: "Home", icon: HomeIcon },
    {
      href: "/agent/tickets",
      label: "Views & Tickets",
      icon: InboxIcon,
      badge: unsolvedCount,
    },
    { href: "/agent/employees", label: "Customers", icon: UsersIcon },
    {
      href: "/agent/organizations",
      label: "Organizations",
      icon: Building2Icon,
    },
  ]

  const automationRail: RailNavItem[] = [
    { href: "/agent/ai-agent", label: "AI agent", icon: MessageSquareTextIcon },
    { href: "/agent/employee-view", label: "Employee view", icon: EyeIcon },
    { href: "/agent/flows", label: "Action Flows", icon: WorkflowIcon },
    { href: "/agent/knowledge", label: "Knowledge", icon: BookOpenIcon },
    { href: "/agent/macros", label: "Macros", icon: ReplyIcon },
    { href: "/agent/reports", label: "Reports", icon: BarChart3Icon },
  ]

  const footerRail: RailNavItem[] = [
    { href: "/agent/channels", label: "Channels", icon: PlugIcon },
    { href: "/agent/settings", label: "Settings", icon: SettingsIcon },
  ]

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  const renderRailButton = (item: RailNavItem) => {
    const active = isActive(item.href)
    const count =
      item.badge && item.badge > 0
        ? item.badge > 99
          ? "99+"
          : String(item.badge)
        : null
    const link = (
      <Link
        key={item.href}
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-9 items-center gap-3 rounded-md text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          navExpanded ? "w-full px-2.5" : "w-9 justify-center",
          active &&
            "bg-[#2f3941] text-white hover:bg-[#2f3941] hover:text-white"
        )}
      >
        <item.icon className="size-[18px] shrink-0" />
        {navExpanded ? (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {count ? (
              <span
                className={cn(
                  "text-xs tabular-nums",
                  active ? "text-white/80" : "text-muted-foreground"
                )}
              >
                {count}
              </span>
            ) : null}
          </>
        ) : count ? (
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[#1f73b7]" />
        ) : null}
      </Link>
    )
    if (navExpanded) return link
    return (
      <Tooltip key={item.href}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {item.label}
          {count ? ` (${count})` : ""}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 bg-background">
        <TrialBanner
          trialEndsAt={trialEndsAt}
          plan={plan}
          activation={activation.percent}
          onOpenLaunchpad={() => setLaunchpadOpen(true)}
        />
        <div className="flex h-12 items-center justify-between gap-2 border-b px-2.5 md:px-3.5">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <MenuIcon className="size-4" />
            </Button>

            <Link
              href="/agent/home"
              className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/70"
            >
              <WorkspaceMark className="h-5" />
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 px-2 text-sm font-medium text-foreground"
                >
                  <span>Support</span>
                  <span className="hidden text-xs font-normal text-muted-foreground xl:inline">
                    · {workspaceName}
                  </span>
                  <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="start">
                <DropdownMenuLabel>Support Workspace</DropdownMenuLabel>
                <DropdownMenuGroup>
                  {primaryRail.map((item) => (
                    <DropdownMenuItem
                      key={item.href}
                      onSelect={() => router.push(item.href)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>AI &amp; Admin</DropdownMenuLabel>
                <DropdownMenuGroup>
                  {[...automationRail, ...footerRail].map((item) => (
                    <DropdownMenuItem
                      key={item.href}
                      onSelect={() => router.push(item.href)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-sm font-normal text-muted-foreground hover:text-foreground"
                >
                  <PlusIcon className="size-3.5" />
                  <span>Add</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48" align="start">
                <DropdownMenuLabel>Create</DropdownMenuLabel>
                <DropdownMenuItem
                  onSelect={() => router.push("/agent/tickets?new=1")}
                >
                  <TicketIcon />
                  <span>Ticket</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push("/agent/employees?new=1")}
                >
                  <UserPlusIcon />
                  <span>Customer</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push("/agent/organizations?new=1")}
                >
                  <Building2Icon />
                  <span>Organization</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => router.push("/agent/knowledge")}
                >
                  <BookOpenIcon />
                  <span>Knowledge article</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <PreviewStateToggle
              initialMode={previewState}
              compact
              className="ml-1 hidden md:inline-flex"
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Change layout"
                      className="hidden md:inline-flex"
                    >
                      <PanelLeftIcon className="size-4 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>Layout</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>Layout</DropdownMenuLabel>
                {LAYOUT_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onSelect={() => writeLayout(opt.value)}
                    className="items-start gap-3 py-2"
                  >
                    <opt.icon className="mt-0.5" />
                    <span className="flex-1">
                      <span className="block text-sm font-medium">
                        {opt.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {opt.description}
                      </span>
                    </span>
                    {layout === opt.value ? (
                      <CheckIcon className="mt-0.5" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search workspace"
                >
                  <SearchIcon className="size-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Search (⌘K)</TooltipContent>
            </Tooltip>

            <Link
              href="/agent/tickets?view=your-unsolved"
              className="hidden h-8 items-center gap-2 rounded-md bg-muted/80 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              <span>Conversations</span>
              <span className="font-semibold text-foreground tabular-nums">
                {unsolvedCount}
              </span>
            </Link>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  asChild
                  className="hidden sm:inline-flex"
                >
                  <Link href="/agent/channels" aria-label="Support channels">
                    <PhoneIcon className="size-4 text-muted-foreground" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Channels</TooltipContent>
            </Tooltip>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Notifications"
                  className="relative"
                >
                  <BellIcon className="size-4 text-muted-foreground" />
                  {recentUpdates.length > 0 ? (
                    <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[#1f73b7]" />
                  ) : null}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="border-b px-3 py-2.5 text-xs font-semibold">
                  Recent updates
                </div>
                {recentUpdates.length ? (
                  <ul className="max-h-72 divide-y overflow-y-auto">
                    {recentUpdates.map((u) => (
                      <li key={u.id}>
                        <Link
                          href={`/agent/tickets/${u.ticketNumber}`}
                          className="block px-3 py-2.5 transition-colors hover:bg-muted/60"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground">
                              #{u.ticketNumber} · {u.subject}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              {timeAgo(new Date(u.createdAt))}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {u.body}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                    No recent updates.
                  </p>
                )}
              </PopoverContent>
            </Popover>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setLaunchpadOpen(true)}
                  aria-label="Launchpad setup guide"
                  className="relative hidden sm:inline-flex"
                >
                  <RocketIcon className="size-4 text-muted-foreground" />
                  {activation.percent < 100 ? (
                    <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[#1f73b7]" />
                  ) : null}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Launchpad ({activation.percent}%)</TooltipContent>
            </Tooltip>

            <CompactAccountSwitcher
              avatarOnly
              fallbackName={agentName}
              fallbackEmail={agentEmail}
              className="ml-1"
            />
          </div>
        </div>
        {layout === "topbar" ? (
          <nav
            aria-label="Primary navigation"
            className="hidden h-11 items-stretch gap-1 overflow-x-auto border-b px-3 md:flex"
          >
            {allNav().map((item) => {
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-2.5 text-sm whitespace-nowrap transition-colors",
                    active
                      ? "border-[#2f3941] font-medium text-foreground dark:border-white"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                  {item.badge ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              )
            })}
          </nav>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Primary navigation"
          className={cn(
            "sticky top-[92px] hidden h-[calc(100svh-92px)] shrink-0 self-start flex-col justify-between overflow-x-hidden overflow-y-auto border-r bg-[#f8f9f9] py-3 transition-[width] duration-200 dark:bg-background",
            layout === "topbar" ? "md:hidden" : "md:flex",
            navExpanded ? "w-56 px-3" : "w-14 items-center px-2.5"
          )}
        >
          <nav
            className={cn(
              "flex flex-col gap-1",
              !navExpanded && "items-center"
            )}
          >
            {navExpanded && (
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Support
              </p>
            )}
            {primaryRail.map(renderRailButton)}
            {navExpanded ? (
              <p className="px-2.5 pt-4 pb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                AI &amp; Admin
              </p>
            ) : (
              <div className="my-2 h-px w-7 bg-border" />
            )}
            {automationRail.map(renderRailButton)}
          </nav>
          <div
            className={cn(
              "flex flex-col gap-1",
              !navExpanded && "items-center"
            )}
          >
            {footerRail.map(renderRailButton)}
            <div
              className={cn(
                "my-1.5 h-px bg-border",
                navExpanded ? "w-full" : "w-7"
              )}
            />
            <button
              type="button"
              onClick={toggleNav}
              aria-label={navExpanded ? "Collapse menu" : "Expand menu"}
              aria-expanded={navExpanded}
              className={cn(
                "flex h-9 items-center gap-3 rounded-md text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                navExpanded ? "w-full px-2.5" : "w-9 justify-center"
              )}
            >
              {navExpanded ? (
                <PanelLeftCloseIcon className="size-[18px] shrink-0" />
              ) : (
                <PanelLeftOpenIcon className="size-[18px] shrink-0" />
              )}
              {navExpanded && <span>Collapse</span>}
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="border-b px-4 py-3 text-left">
            <SheetTitle className="flex items-center gap-2 text-sm">
              <WorkspaceMark className="h-5" />
              <span>{workspaceName}</span>
            </SheetTitle>
          </SheetHeader>
          <nav className="space-y-4 p-3">
            <div className="space-y-1">
              <div className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Support
              </div>
              {primaryRail.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-muted",
                    isActive(item.href) && "bg-[#2f3941] font-medium text-white"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <item.icon className="size-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="text-xs tabular-nums opacity-80">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
            <div className="space-y-1">
              <div className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Automation &amp; Admin
              </div>
              {[...automationRail, ...footerRail].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-muted",
                    isActive(item.href) && "bg-[#2f3941] font-medium text-white"
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </SheetContent>
      </Sheet>

      <SetupComplete percent={activation.percent} onTrial={plan === "TRIAL"} />

      <Dialog open={launchpadOpen} onOpenChange={setLaunchpadOpen}>
        <DialogContent className="max-w-lg p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Launchpad setup checklist</DialogTitle>
            <DialogDescription>
              Complete these steps to configure your service desk.
            </DialogDescription>
          </DialogHeader>
          <div onClick={() => setLaunchpadOpen(false)}>
            <SetupChecklist {...activation} />
          </div>
        </DialogContent>
      </Dialog>

      <CommandDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Search workspace"
        description="Search tickets, customers, and organizations"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search tickets, customers, or organizations…"
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList>
            <CommandEmpty>No matching results found.</CommandEmpty>
            {results?.tickets.length ? (
              <CommandGroup heading="Tickets">
                {results.tickets.map((t) => (
                  <CommandItem
                    key={t.id}
                    onSelect={() => {
                      setSearchOpen(false)
                      router.push(`/agent/tickets/${t.number}`)
                    }}
                  >
                    <TicketIcon />
                    <span className="truncate">
                      #{t.number} · {t.subject}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results?.customers.length ? (
              <CommandGroup heading="Customers">
                {results.customers.map((c) => (
                  <CommandItem
                    key={c.id}
                    onSelect={() => {
                      setSearchOpen(false)
                      router.push(
                        `/agent/employees?q=${encodeURIComponent(c.email)}`
                      )
                    }}
                  >
                    <UsersIcon />
                    <span className="truncate">{c.name}</span>
                    <span className="ml-auto truncate text-xs text-muted-foreground">
                      {c.email}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results?.organizations.length ? (
              <CommandGroup heading="Organizations">
                {results.organizations.map((o) => (
                  <CommandItem
                    key={o.id}
                    onSelect={() => {
                      setSearchOpen(false)
                      router.push(
                        `/agent/organizations?q=${encodeURIComponent(o.name)}`
                      )
                    }}
                  >
                    <Building2Icon />
                    <span className="truncate">{o.name}</span>
                    {o.domain ? (
                      <span className="ml-auto truncate text-xs text-muted-foreground">
                        {o.domain}
                      </span>
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  )
}
