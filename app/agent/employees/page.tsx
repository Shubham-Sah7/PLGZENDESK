import type { Metadata } from "next"

import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { CustomersClient } from "./customers-client"

export const metadata: Metadata = { title: "Customers" }

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    filter?: string
    dir?: string
    new?: string
  }>
}) {
  const agent = await requireAgent()
  const sp = await searchParams
  const q = sp.q?.trim().slice(0, 100) ?? ""
  const filter = sp.filter === "suspended" ? "suspended" : "all"
  const dir: "asc" | "desc" = sp.dir === "desc" ? "desc" : "asc"

  const empty = await isEmptyPreview()
  const [requesters, organizations] = empty
    ? [[], []]
    : await Promise.all([
        prisma.requester.findMany({
          where: {
            workspaceId: agent.workspaceId,
            suspended: filter === "suspended",
            ...(q
              ? {
                  OR: [
                    { name: { contains: q, mode: "insensitive" } },
                    { email: { contains: q, mode: "insensitive" } },
                    { tags: { has: q.toLowerCase() } },
                  ],
                }
              : {}),
          },
          include: {
            organization: { select: { name: true } },
            tickets: {
              select: { number: true },
              orderBy: { updatedAt: "desc" },
              take: 1,
            },
          },
          orderBy: { name: dir },
        }),
        prisma.organization.findMany({
          where: { workspaceId: agent.workspaceId },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
      ])

  const customers = requesters.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    tags: r.tags,
    timezone: r.timezone,
    suspended: r.suspended,
    organizationId: r.organizationId,
    organizationName: r.organization?.name ?? null,
    latestTicketNumber: r.tickets[0]?.number ?? null,
  }))

  return (
    <CustomersClient
      customers={customers}
      organizations={organizations}
      filter={filter}
      q={q}
      dir={dir}
      openNew={sp.new === "1"}
    />
  )
}
