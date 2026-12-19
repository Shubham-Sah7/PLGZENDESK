import type { Metadata } from "next"
import Link from "next/link"
import { subDays } from "date-fns"
import {
  ArchiveIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  RefreshCwIcon,
  TicketIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react"

import { PersonAvatar } from "@/components/relay/person-avatar"
import { WelcomeDialog } from "@/components/relay/welcome-dialog"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { NextStep } from "@/components/relay/next-step"
import { getActivation } from "@/lib/activation"
import { STATUS_LABEL, UNSOLVED_STATUSES } from "@/lib/constants"
import { timeAgo } from "@/lib/format"
import { isEmptyPreview } from "@/lib/preview-state"
import type { Channel, TicketStatus } from "@/lib/generated/prisma/enums"
import type { Prisma } from "@/lib/generated/prisma/client"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { cn } from "@/lib/utils"
import { HomeFilters } from "./home-filters"

export const metadata: Metadata = { title: "Get Started" }

const STATUS_DOT_STYLE: Record<TicketStatus, string> = {
  NEW: "bg-amber-500",
  OPEN: "bg-red-600",
  PENDING: "bg-sky-500",
  ON_HOLD: "bg-zinc-500",
  SOLVED: "bg-emerald-600",
  CLOSED: "bg-zinc-400",
}

const VALID_STATUSES: TicketStatus[] = [
  "NEW",
  "OPEN",
  "PENDING",
  "ON_HOLD",
  "SOLVED",
  "CLOSED",
]
const VALID_CHANNELS: Channel[] = ["EMAIL", "SLACK", "TEAMS", "WEB", "AI_AGENT"]

function compactAge(date: Date) {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - date.getTime()) / 60_000)
  )
  if (diffMin < 60) return `${diffMin}m`
  const diffHours = Math.round(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h`
  return `${Math.round(diffHours / 24)}d`
}

type WorkTab = "tickets" | "auto-assist" | "ccd" | "following" | "completed"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    welcome?: string
    work?: string
    status?: string
    channel?: string
    sort?: string
  }>
}) {
  const agent = await requireAgent()
  const sp = await searchParams
  const work: WorkTab =
    sp.work === "auto-assist" ||
    sp.work === "ccd" ||
    sp.work === "following" ||
    sp.work === "completed"
      ? sp.work
      : "tickets"
  const statusFilter = VALID_STATUSES.includes(sp.status as TicketStatus)
    ? (sp.status as TicketStatus)
    : undefined
  const channelFilter = VALID_CHANNELS.includes(sp.channel as Channel)
    ? (sp.channel as Channel)
    : undefined
  const sort = sp.sort ?? "recommended"

  const workspaceId = agent.workspaceId
  const weekAgo = subDays(new Date(), 7)
  const monthAgo = subDays(new Date(), 30)

  const baseWhere: Prisma.TicketWhereInput = {
    workspaceId,
    suspended: false,
    deletedAt: null,
  }

  let workWhere: Prisma.TicketWhereInput
  switch (work) {
    case "auto-assist":
      workWhere = {
        ...baseWhere,
        OR: [{ channel: "AI_AGENT" }, { aiResolved: true }],
      }
      break
    case "ccd":
      workWhere = {
        ...baseWhere,
        assigneeId: { not: agent.id },
        status: { in: UNSOLVED_STATUSES },
      }
      break
    case "following":
      workWhere = {
        ...baseWhere,
        messages: { some: { agentId: agent.id } },
        status: { in: UNSOLVED_STATUSES },
      }
      break
    case "completed":
      workWhere = {
        ...baseWhere,
        status: { in: ["SOLVED", "CLOSED"] },
        solvedAt: { gte: monthAgo },
      }
      break
    case "tickets":
    default:
      workWhere = {
        ...baseWhere,
        assigneeId: agent.id,
        status: { in: UNSOLVED_STATUSES },
      }
  }

  const where: Prisma.TicketWhereInput = {
    ...workWhere,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(channelFilter ? { channel: channelFilter } : {}),
  }

  const orderBy: Prisma.TicketOrderByWithRelationInput[] =
    sort === "newest"
      ? [{ createdAt: "desc" }]
      : sort === "oldest"
        ? [{ createdAt: "asc" }]
        : sort === "priority"
          ? [{ priority: "desc" }, { updatedAt: "desc" }]
          : [{ priority: "desc" }, { updatedAt: "desc" }]

  const empty = await isEmptyPreview()
  const [activation, tickets, solvedWeek, openGroups, recentUpdates, aiAgent] =
    empty
      ? await Promise.all([
          getActivation(workspaceId),
          Promise.resolve([]),
          Promise.resolve(0),
          Promise.resolve(0),
          Promise.resolve([]),
          prisma.aiAgent.findUnique({
            where: { workspaceId },
            select: { name: true },
          }),
        ])
      : await Promise.all([
          getActivation(workspaceId),
          prisma.ticket.findMany({
            where,
            include: {
              requester: { select: { name: true } },
              messages: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: { body: true },
              },
            },
            orderBy,
            take: 25,
          }),
          prisma.ticket.count({
            where: { ...baseWhere, solvedAt: { gte: weekAgo } },
          }),
          prisma.ticket.count({
            where: { ...baseWhere, status: { in: UNSOLVED_STATUSES } },
          }),
          prisma.message.findMany({
            where: {
              ticket: { workspaceId, deletedAt: null },
              authorType: { in: ["AGENT", "AI"] },
            },
            include: { ticket: { select: { number: true, subject: true } } },
            orderBy: { createdAt: "desc" },
            take: 4,
          }),
          prisma.aiAgent.findUnique({
            where: { workspaceId },
            select: { name: true },
          }),
        ])

  const buildWorkHref = (target: WorkTab) =>
    target === "tickets" ? "/agent/home" : `/agent/home?work=${target}`

  const navItem = (tab: WorkTab, label: string, Icon: typeof TicketIcon) => {
    const active = work === tab
    return (
      <Link
        href={buildWorkHref(tab)}
        className={cn(
          "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted",
          active && "bg-[#2f3941] font-medium text-white hover:bg-[#2f3941]"
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
      </Link>
    )
  }

  return (
    <div className="flex min-h-[calc(100svh-5.75rem)] flex-col lg:flex-row">
      {sp.welcome === "1" && aiAgent ? (
        <WelcomeDialog
          workspaceName={agent.workspace.name}
          aiName={aiAgent.name}
        />
      ) : null}

      <aside className="shrink-0 border-b p-4 lg:w-60 lg:border-r-0 lg:border-b-0">
        <h1 className="mb-5 px-1 text-lg font-semibold tracking-tight">
          Get Started
        </h1>
        <div className="space-y-5">
          <div>
            <div className="mb-1.5 border-b px-1 pb-1.5 text-xs font-medium text-muted-foreground">
              Your work
            </div>
            <nav className="flex gap-1 overflow-x-auto lg:flex-col">
              {navItem("tickets", "Tickets", TicketIcon)}
              {navItem("auto-assist", "Auto assist", RefreshCwIcon)}
            </nav>
          </div>

          <div>
            <div className="mb-1.5 border-b px-1 pb-1.5 text-xs font-medium text-muted-foreground">
              Shared work
            </div>
            <nav className="flex gap-1 overflow-x-auto lg:flex-col">
              {navItem("ccd", "CC'd", UserPlusIcon)}
              {navItem("following", "Following", UsersIcon)}
            </nav>
          </div>

          <div>
            <div className="mb-1.5 border-b px-1 pb-1.5 text-xs font-medium text-muted-foreground">
              Completed work
            </div>
            <nav className="flex gap-1 overflow-x-auto lg:flex-col">
              {navItem("completed", "Last 30 days", ArchiveIcon)}
            </nav>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 px-4 py-4 md:px-6">
        <NextStep {...activation} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
          <span className="text-sm font-medium text-foreground tabular-nums">
            {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
          </span>
          <HomeFilters
            status={statusFilter}
            channel={channelFilter}
            sort={sort}
          />
        </div>

        {tickets.length ? (
          <ul className="divide-y border-b">
            {tickets.map((t) => {
              const preview = t.messages[0]?.body ?? ""
              return (
                <li key={t.id}>
                  <Link
                    href={`/agent/tickets/${t.number}`}
                    className="flex items-start gap-3.5 px-2 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <PersonAvatar
                      name={t.requester.name}
                      bot={t.channel === "AI_AGENT"}
                      className="mt-0.5 size-8 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {t.subject}
                        </span>
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                          {compactAge(t.updatedAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground">
                          <span
                            className={cn(
                              "size-2.5 rounded-[2px]",
                              STATUS_DOT_STYLE[t.status]
                            )}
                          />
                          {STATUS_LABEL[t.status]}
                        </span>
                        {preview ? (
                          <span className="truncate">{preview}</span>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {timeAgo(t.updatedAt)} | #{t.number} ·{" "}
                        {t.requester.name}
                      </div>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty className="py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CheckCircle2Icon />
              </EmptyMedia>
              <EmptyTitle>All caught up</EmptyTitle>
              <EmptyDescription>
                No tickets match this filter right now.{" "}
                <Link
                  href="/agent/tickets"
                  className="text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
                >
                  Open Views
                </Link>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      <aside className="w-full shrink-0 space-y-3.5 p-4 lg:w-72">
        <Card className="rounded-lg py-4 shadow-none">
          <CardContent className="space-y-1.5 px-4 text-center">
            <div className="text-sm font-medium text-foreground">
              Add more support channels
            </div>
            <Link
              href="/agent/channels"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
            >
              View all setup guides <ArrowRightIcon className="size-3.5" />
            </Link>
            <div className="pt-1 text-[11px] text-muted-foreground">
              Setup {activation.percent}% complete ({activation.completed}/
              {activation.total})
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg py-4 shadow-none">
          <CardContent className="px-4">
            <div className="text-sm font-semibold text-foreground">
              Ticket statistics
            </div>
            <div className="text-xs text-muted-foreground">This week</div>
            <div className="mt-4 text-center">
              <div className="text-2xl font-semibold text-[#1f73b7] tabular-nums dark:text-[#6aa8e0]">
                {solvedWeek}
              </div>
              <div className="text-xs text-muted-foreground">Solved</div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg py-4 shadow-none">
          <CardContent className="px-4">
            <div className="text-sm font-semibold text-foreground">
              Open tickets
            </div>
            <div className="mt-4 text-center">
              <div className="text-2xl font-semibold text-[#1f73b7] tabular-nums dark:text-[#6aa8e0]">
                {openGroups}
              </div>
              <div className="text-xs text-muted-foreground">Your groups</div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg py-4 shadow-none">
          <CardContent className="px-4">
            <div className="text-sm font-semibold text-foreground">Updates</div>
            {recentUpdates.length ? (
              <ul className="mt-2.5 space-y-2 text-xs">
                {recentUpdates.map((u) => (
                  <li key={u.id}>
                    <Link
                      href={`/agent/tickets/${u.ticket.number}`}
                      className="block rounded p-1 transition-colors hover:bg-muted"
                    >
                      <div className="truncate font-medium text-foreground">
                        #{u.ticket.number} · {u.ticket.subject}
                      </div>
                      <div className="truncate text-muted-foreground">
                        {u.body}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                No recent updates.
              </p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
