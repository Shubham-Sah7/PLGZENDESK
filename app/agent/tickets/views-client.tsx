"use client"

import { Fragment, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  InboxIcon,
  PlayIcon,
  PlusCircleIcon,
  RefreshCwIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
  TICKET_VIEWS,
  type TicketViewId,
} from "@/lib/constants"
import { timeAgo } from "@/lib/format"
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
} from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { bulkUpdateTickets, type BulkTicketAction } from "./actions"
import { NewTicketDialog } from "./new-ticket-dialog"
import { SlaBadge } from "@/components/relay/sla-badge"
import type { SlaState } from "@/lib/sla"

export type ViewTicketItem = {
  id: string
  number: number
  subject: string
  status: TicketStatus
  category: TicketCategory
  type: TicketType
  priority: TicketPriority
  createdAt: Date
  updatedAt: Date
  requester: { name: string }
  assignee: { name: string } | null
  sla: SlaState | null
}

const STATUS_BADGE: Record<TicketStatus, string> = {
  NEW: "bg-amber-400 text-amber-950",
  OPEN: "bg-[#cc3340] text-white",
  PENDING: "bg-[#1f73b7] text-white",
  ON_HOLD: "bg-zinc-800 text-white",
  SOLVED: "bg-zinc-500 text-white",
  CLOSED: "bg-zinc-300 text-zinc-800",
}

const STATUS_DOT_COLOR: Record<TicketStatus, string> = {
  NEW: "bg-amber-500",
  OPEN: "bg-red-600",
  PENDING: "bg-sky-500",
  ON_HOLD: "bg-zinc-500",
  SOLVED: "bg-emerald-600",
  CLOSED: "bg-zinc-400",
}

export function ViewsClient({
  view,
  viewLabel,
  counts,
  tickets,
  total,
  page,
  pages,
  q,
  sort,
  dir,
  requesters,
  openNew,
}: {
  view: TicketViewId
  viewLabel: string
  counts: number[]
  tickets: ViewTicketItem[]
  total: number
  page: number
  pages: number
  q: string
  sort: string
  dir: "asc" | "desc"
  requesters: { id: string; name: string; email: string }[]
  openNew: boolean
}) {
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [filterOpen, setFilterOpen] = useState(Boolean(q))
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [pending, startTransition] = useTransition()

  const visibleIds = tickets.map((t) => t.id)
  const activeSelected = selectedIds.filter((id) => visibleIds.includes(id))
  const allSelected =
    visibleIds.length > 0 && activeSelected.length === visibleIds.length

  function toggleAll(checked: boolean) {
    setSelectedIds(checked ? visibleIds : [])
  }

  function toggleOne(id: string, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)
    )
  }

  function href(params: Record<string, string | number | undefined>) {
    const s = new URLSearchParams()
    const merged = { view, q: q || undefined, sort, dir, ...params }
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== "") s.set(k, String(v))
    }
    return `/agent/tickets?${s.toString()}`
  }

  function sortHref(col: string) {
    const nextDir = sort === col && dir === "desc" ? "asc" : "desc"
    return href({ sort: col, dir: nextDir, page: 1 })
  }

  function runBulk(action: BulkTicketAction, label: string) {
    if (!activeSelected.length) {
      toast.info("Select one or more tickets first.")
      return
    }
    startTransition(async () => {
      const res = await bulkUpdateTickets(activeSelected, action)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      setSelectedIds([])
      toast.success(`${label} (${activeSelected.length})`)
      router.refresh()
    })
  }

  const mainViews = TICKET_VIEWS.map((v, idx) => ({
    ...v,
    count: counts[idx] ?? 0,
  })).filter((v) => v.group === "main")
  const footerViews = TICKET_VIEWS.map((v, idx) => ({
    ...v,
    count: counts[idx] ?? 0,
  })).filter((v) => v.group === "footer")

  return (
    <div className="flex min-h-[calc(100svh-5.75rem)] flex-col md:flex-row">
      {sidebarOpen ? (
        <aside className="relative shrink-0 border-b bg-background md:w-64 md:border-r md:border-b-0">
          <div className="flex items-center justify-between px-4 pt-4 pb-3">
            <h2 className="text-base font-semibold tracking-tight">Views</h2>
            <div className="flex items-center gap-1">
              <NewTicketDialog
                requesters={requesters}
                defaultOpen={openNew}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="New ticket"
                    title="New ticket"
                  >
                    <PlusCircleIcon className="size-4 text-muted-foreground" />
                  </Button>
                }
              />
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => router.refresh()}
                aria-label="Refresh views"
                title="Refresh views"
              >
                <RefreshCwIcon className="size-3.5 text-muted-foreground" />
              </Button>
            </div>
          </div>

          <nav aria-label="Ticket views" className="px-2 pb-4">
            <ul className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
              {mainViews.map((v) => {
                const active = v.id === view
                return (
                  <li key={v.id} className="shrink-0">
                    <Link
                      href={`/agent/tickets?view=${v.id}`}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-md px-3 py-1.5 text-[13px] transition-colors hover:bg-muted/70",
                        active &&
                          "bg-[#edf4ff] font-medium text-foreground hover:bg-[#edf4ff] dark:bg-[#1f73b7]/20"
                      )}
                    >
                      <span className="truncate">{v.label}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {v.count}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>

            <div className="my-4 hidden border-t md:block" />

            <ul className="hidden space-y-0.5 md:block">
              {footerViews.map((v) => {
                const active = v.id === view
                return (
                  <li key={v.id}>
                    <Link
                      href={`/agent/tickets?view=${v.id}`}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-md px-3 py-1.5 text-[13px] transition-colors hover:bg-muted/70",
                        active &&
                          "bg-[#edf4ff] font-medium text-foreground hover:bg-[#edf4ff] dark:bg-[#1f73b7]/20"
                      )}
                    >
                      <span className="truncate">{v.label}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {v.count}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse views sidebar"
            className="absolute top-12 -right-3 z-10 hidden size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-xs hover:text-foreground md:flex"
          >
            <ChevronLeftIcon className="size-3.5" />
          </button>
        </aside>
      ) : (
        <div className="relative hidden w-3 shrink-0 border-r bg-muted/20 md:block">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Expand views sidebar"
            className="absolute top-12 -right-3 z-10 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-xs hover:text-foreground"
          >
            <ChevronRightIcon className="size-3.5" />
          </button>
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-4 p-4 md:px-8 md:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{viewLabel}</h1>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  className="h-9 gap-1.5 border-[#1f73b7]/40 px-3.5 text-[#1f73b7] hover:bg-[#edf4ff]/60 hover:text-[#1f73b7] dark:text-[#6aa8e0]"
                >
                  <span>
                    Actions
                    {activeSelected.length > 0
                      ? ` (${activeSelected.length})`
                      : ""}
                  </span>
                  <ChevronDownIcon className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>
                  {activeSelected.length > 0
                    ? `${activeSelected.length} selected`
                    : "Select rows to act"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onSelect={() => runBulk("OPEN", "Marked Open")}
                  >
                    Mark as Open
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => runBulk("PENDING", "Marked Pending")}
                  >
                    Mark as Pending
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => runBulk("SOLVED", "Marked Solved")}
                  >
                    Mark as Solved
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => runBulk("ASSIGN_ME", "Assigned to you")}
                  >
                    Assign to me
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => runBulk("UNASSIGN", "Unassigned")}
                  >
                    Unassign
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {view === "suspended" || view === "deleted" ? (
                  <DropdownMenuItem
                    onSelect={() => runBulk("RESTORE", "Restored")}
                  >
                    Restore tickets
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem
                      onSelect={() => runBulk("SUSPEND", "Suspended")}
                    >
                      Suspend
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => runBulk("DELETE", "Deleted")}
                    >
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-1.5 px-3 text-[#1f73b7] hover:bg-[#edf4ff]/60 hover:text-[#1f73b7] dark:text-[#6aa8e0]"
              disabled={!tickets.length}
              onClick={() => {
                const first = tickets[0]
                if (first) router.push(`/agent/tickets/${first.number}`)
              }}
            >
              <span className="flex size-5 items-center justify-center rounded-full border border-[#1f73b7]/40">
                <PlayIcon className="size-2.5 fill-current" />
              </span>
              <span>Play</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFilterOpen((o) => !o)}
            className="h-8 gap-1.5 border-[#1f73b7]/50 px-3 text-xs font-medium text-[#1f73b7] hover:bg-[#edf4ff]/60 hover:text-[#1f73b7] dark:text-[#6aa8e0]"
          >
            <SlidersHorizontalIcon className="size-3.5" />
            <span>Filter</span>
          </Button>

          {filterOpen ? (
            <form
              action="/agent/tickets"
              className="flex flex-1 flex-wrap items-center gap-2 sm:max-w-md"
            >
              <input type="hidden" name="view" value={view} />
              <div className="relative min-w-48 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="q"
                  defaultValue={q}
                  placeholder="Search subject, requester, tag or #number"
                  className="h-8 pl-8 text-xs"
                  aria-label="Filter tickets"
                />
              </div>
              {q ? (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  asChild
                  aria-label="Clear filter"
                >
                  <Link href={`/agent/tickets?view=${view}`}>
                    <XIcon className="size-3.5" />
                  </Link>
                </Button>
              ) : null}
            </form>
          ) : null}
        </div>

        <div className="text-xs text-muted-foreground">
          {total} {total === 1 ? "ticket" : "tickets"}
          {q ? ` matching “${q}”` : ""}
        </div>

        {tickets.length ? (
          <div className="overflow-x-auto border-b">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(c) => toggleAll(c === true)}
                      aria-label="Select all tickets"
                    />
                  </TableHead>
                  <TableHead className="w-24 whitespace-nowrap">
                    Next SLA
                  </TableHead>
                  <TableHead className="w-28 whitespace-nowrap">
                    Ticket status
                  </TableHead>
                  <TableHead>
                    <Link
                      href={sortHref("subject")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Subject{" "}
                      <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <Link
                      href={sortHref("requester")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Requester{" "}
                      <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    <Link
                      href={sortHref("requested")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Requested{" "}
                      <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    <Link
                      href={sortHref("type")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Type <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    <Link
                      href={sortHref("priority")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Priority{" "}
                      <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((t, index) => {
                  const selected = activeSelected.includes(t.id)
                  const highlight =
                    selected || (activeSelected.length === 0 && index === 0)
                  const newGroup =
                    index === 0 || tickets[index - 1]!.status !== t.status
                  return (
                    <Fragment key={t.id}>
                      {newGroup && (
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableCell
                            colSpan={8}
                            className="py-2 text-xs text-muted-foreground"
                          >
                            Status category:{" "}
                            <span className="font-semibold text-foreground">
                              {STATUS_LABEL[t.status]}
                            </span>
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow
                        className={cn(
                          "group transition-colors hover:bg-muted/40",
                          highlight && "border-l-3 border-l-[#1f73b7]"
                        )}
                      >
                        <TableCell>
                          <Checkbox
                            checked={selected}
                            onCheckedChange={(c) => toggleOne(t.id, c === true)}
                            aria-label={`Select ticket #${t.number}`}
                          />
                        </TableCell>
                        <TableCell>
                          <SlaBadge sla={t.sla} />
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold",
                              STATUS_BADGE[t.status]
                            )}
                          >
                            {STATUS_LABEL[t.status]}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-sm">
                          <Link
                            href={`/agent/tickets/${t.number}`}
                            className="flex items-center gap-2 font-normal text-foreground hover:text-[#1f73b7] hover:underline"
                          >
                            <span
                              title={STATUS_LABEL[t.status]}
                              className={cn(
                                "size-2 shrink-0 rounded-[2px]",
                                STATUS_DOT_COLOR[t.status]
                              )}
                            />
                            <span className="truncate">{t.subject}</span>
                          </Link>
                        </TableCell>
                        <TableCell className="hidden max-w-48 truncate text-foreground md:table-cell">
                          {t.requester.name}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                          {timeAgo(new Date(t.createdAt))}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-foreground lg:table-cell">
                          {TYPE_LABEL[t.type]}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-foreground lg:table-cell">
                          {PRIORITY_LABEL[t.priority]}
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Empty className="py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <InboxIcon />
                </EmptyMedia>
                <EmptyTitle>No tickets in this view</EmptyTitle>
                <EmptyDescription>
                  {q
                    ? "Try a different search."
                    : "Nothing in this view right now."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        )}

        {pages > 1 ? (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Page {page} of {pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                asChild
                className={cn(page <= 1 && "pointer-events-none opacity-50")}
              >
                {page > 1 ? (
                  <Link href={href({ page: page - 1 })}>Previous</Link>
                ) : (
                  <span>Previous</span>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className={cn(
                  page >= pages && "pointer-events-none opacity-50"
                )}
              >
                {page < pages ? (
                  <Link href={href({ page: page + 1 })}>Next</Link>
                ) : (
                  <span>Next</span>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
