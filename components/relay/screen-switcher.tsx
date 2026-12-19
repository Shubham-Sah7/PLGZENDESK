"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeftIcon, ChevronRightIcon, LayersIcon } from "lucide-react"

import { PreviewStateToggle } from "@/components/relay/preview-state-toggle"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type Screen = {
  label: string
  href: string
  group: string
  match?: (path: string) => boolean
}

/** Every screen in the product, in walkthrough order. */
const SCREENS: Screen[] = [
  {
    group: "Get started",
    label: "Onboarding wizard",
    href: "/onboarding?preview=1",
    match: (p) => p.startsWith("/onboarding"),
  },
  { group: "Support", label: "Home dashboard", href: "/agent/home" },
  {
    group: "Support",
    label: "Ticket views",
    href: "/agent/tickets",
    match: (p) => p === "/agent/tickets",
  },
  {
    group: "Support",
    label: "Ticket detail",
    href: "/agent/tickets/1",
    match: (p) => /^\/agent\/tickets\/\d+/.test(p),
  },
  { group: "Support", label: "Customers", href: "/agent/employees" },
  {
    group: "Support",
    label: "Customer profile",
    href: "/agent/employees/first",
  },
  { group: "Support", label: "Organizations", href: "/agent/organizations" },
  {
    group: "Support",
    label: "Organization profile",
    href: "/agent/organizations/first",
  },
  { group: "Support", label: "Reports", href: "/agent/reports" },
  {
    group: "AI & Admin",
    label: "AI agent + playground",
    href: "/agent/ai-agent",
  },
  {
    group: "AI & Admin",
    label: "Employee view (Slack / Teams)",
    href: "/agent/employee-view",
  },
  {
    group: "AI & Admin",
    label: "Action Flows",
    href: "/agent/flows",
    match: (p) => p === "/agent/flows",
  },
  {
    group: "AI & Admin",
    label: "Flow editor",
    href: "/agent/flows/first",
    match: (p) => /^\/agent\/flows\/.+/.test(p),
  },
  { group: "AI & Admin", label: "Knowledge", href: "/agent/knowledge" },
  { group: "AI & Admin", label: "Macros", href: "/agent/macros" },
  {
    group: "AI & Admin",
    label: "Channels (Slack / Teams)",
    href: "/agent/channels",
  },
  { group: "AI & Admin", label: "Settings & plan", href: "/agent/settings" },
  // A static page (public/case-study), so it opens with a full page load.
  { group: "About", label: "Design case study", href: "/case-study" },
]

const GROUPS = [...new Set(SCREENS.map((s) => s.group))]

function isCurrent(screen: Screen, path: string) {
  return screen.match
    ? screen.match(path)
    : path === screen.href || path.startsWith(`${screen.href}/`)
}

function subscribeWide(cb: () => void) {
  const mq = window.matchMedia("(min-width: 1280px)")
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

export function ScreenSwitcher() {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const index = SCREENS.findIndex((s) => isCurrent(s, pathname))
  const current = index >= 0 ? SCREENS[index] : null
  const hidden =
    pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")
  const inWorkspace = pathname.startsWith("/agent")
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia("(min-width: 1280px)").matches,
    () => true
  )

  const openScreen = (href: string) => {
    if (href === "/case-study") window.location.assign(href)
    else router.push(href)
  }

  const go = (i: number) => {
    const target = SCREENS[(i + SCREENS.length) % SCREENS.length]!
    openScreen(target.href)
  }

  // Alt + ← / → steps through screens; Alt + S opens the list.
  useEffect(() => {
    if (hidden) return
    function onKey(e: KeyboardEvent) {
      if (!e.altKey || e.metaKey || e.ctrlKey) return
      const t = e.target as HTMLElement | null
      if (
        t &&
        (t.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))
      )
        return
      if (e.code === "ArrowRight") {
        e.preventDefault()
        go(index + 1)
      } else if (e.code === "ArrowLeft") {
        e.preventDefault()
        go(index <= 0 ? SCREENS.length - 1 : index - 1)
      } else if (e.code === "KeyS") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, hidden])

  if (hidden) return null

  return (
    <div
      className={cn(
        "fixed z-50 flex items-center gap-0.5 rounded-full border bg-background/95 p-0.5 shadow-lg backdrop-blur",
        inWorkspace
          ? "bottom-4 left-1/2 -translate-x-1/2 xl:top-[5px] xl:bottom-auto xl:left-[230px] xl:translate-x-0 xl:shadow-none"
          : "bottom-4 left-1/2 -translate-x-1/2"
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label="Previous screen"
        onClick={() => go(index <= 0 ? SCREENS.length - 1 : index - 1)}
      >
        <ChevronLeftIcon />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-md px-3"
            aria-label="All screens"
          >
            <LayersIcon />
            <span className="max-w-44 truncate">
              {current?.label ?? "Screens"}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {index >= 0
                ? `${index + 1}/${SCREENS.length}`
                : `${SCREENS.length}`}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side={inWorkspace && wide ? "bottom" : "top"}
          align="center"
          className="w-72 p-0"
        >
          <Command>
            <CommandInput placeholder="Jump to a screen…" />
            <CommandList>
              <CommandEmpty>No screen found.</CommandEmpty>
              {GROUPS.map((group) => (
                <CommandGroup key={group} heading={group}>
                  {SCREENS.map((s, i) =>
                    s.group === group ? (
                      <CommandItem
                        key={s.href}
                        value={`${s.group} ${s.label}`}
                        onSelect={() => {
                          setOpen(false)
                          openScreen(s.href)
                        }}
                        className={cn(
                          i === index && "font-medium text-primary"
                        )}
                      >
                        <span className="w-5 text-xs text-muted-foreground tabular-nums">
                          {i + 1}
                        </span>
                        {s.label}
                      </CommandItem>
                    ) : null
                  )}
                </CommandGroup>
              ))}
            </CommandList>
            <div className="border-t px-3 py-2 text-[11px] text-muted-foreground">
              Alt + ← / → to step through · Alt + S to open
            </div>
          </Command>
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label="Next screen"
        onClick={() => go(index + 1)}
      >
        <ChevronRightIcon />
      </Button>
      {pathname.startsWith("/agent") ? (
        <>
          <span className="mx-0.5 h-4 w-px bg-border" aria-hidden />
          <PreviewStateToggle compact />
        </>
      ) : null}
    </div>
  )
}
