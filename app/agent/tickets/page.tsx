import type { Metadata } from "next"

import { TICKET_VIEWS, isTicketView } from "@/lib/constants"
import type { Prisma } from "@/lib/generated/prisma/client"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { slaFor } from "@/lib/sla"
import { viewWhere } from "@/lib/tickets"
import { ViewsClient } from "./views-client"

export const metadata: Metadata = { title: "Views" }

const PAGE_SIZE = 25

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string
    q?: string
    page?: string
    sort?: string
    dir?: string
    new?: string
  }>
}) {
  const agent = await requireAgent()
  const sp = await searchParams
  const view = isTicketView(sp.view) ? sp.view : "your-unsolved"
  const q = sp.q?.trim().slice(0, 100) ?? ""
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1)
  const sort = sp.sort ?? "updated"
  const dir: "asc" | "desc" = sp.dir === "asc" ? "asc" : "desc"

  const empty = await isEmptyPreview()
  const counts = empty
    ? TICKET_VIEWS.map(() => 0)
    : await Promise.all(
        TICKET_VIEWS.map((v) =>
          prisma.ticket.count({
            where: viewWhere(v.id, agent.workspaceId, agent.id),
          })
        )
      )

  const numberQuery = /^#?\d+$/.test(q)
    ? Number.parseInt(q.replace("#", ""), 10)
    : null
  const where: Prisma.TicketWhereInput = {
    AND: [
      viewWhere(view, agent.workspaceId, agent.id),
      ...(q
        ? [
            {
              OR: [
                { subject: { contains: q, mode: "insensitive" as const } },
                {
                  requester: {
                    name: { contains: q, mode: "insensitive" as const },
                  },
                },
                { tags: { has: q.toLowerCase() } },
                ...(numberQuery ? [{ number: numberQuery }] : []),
              ],
            },
          ]
        : []),
    ],
  }

  let orderBy: Prisma.TicketOrderByWithRelationInput
  switch (sort) {
    case "subject":
      orderBy = { subject: dir }
      break
    case "requester":
      orderBy = { requester: { name: dir } }
      break
    case "requested":
      orderBy = { createdAt: dir }
      break
    case "type":
      orderBy = { type: dir }
      break
    case "priority":
      orderBy = { priority: dir }
      break
    case "updated":
    default:
      orderBy = { updatedAt: dir }
      break
  }

  const [tickets, total, requesters] = empty
    ? [[], 0, []]
    : await Promise.all([
        prisma.ticket.findMany({
          where,
          select: {
            id: true,
            number: true,
            subject: true,
            status: true,
            category: true,
            type: true,
            priority: true,
            createdAt: true,
            updatedAt: true,
            requester: { select: { name: true } },
            assignee: { select: { name: true } },
            messages: {
              select: { authorType: true, isInternal: true, createdAt: true },
            },
          },
          // Group rows by status category (New, Open, Pending…) like a support view.
          orderBy: [{ status: "asc" }, orderBy],
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        prisma.ticket.count({ where }),
        prisma.requester.findMany({
          where: { workspaceId: agent.workspaceId, suspended: false },
          select: { id: true, name: true, email: true },
          orderBy: { name: "asc" },
        }),
      ])

  const viewLabel = TICKET_VIEWS.find((v) => v.id === view)!.label
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <ViewsClient
      view={view}
      viewLabel={viewLabel}
      counts={counts}
      tickets={tickets.map(({ messages, ...t }) => ({
        ...t,
        sla: slaFor(t, messages),
      }))}
      total={total}
      page={page}
      pages={pages}
      q={q}
      sort={sort}
      dir={dir}
      requesters={requesters}
      openNew={sp.new === "1"}
    />
  )
}
