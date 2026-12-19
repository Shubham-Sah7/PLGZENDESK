import type { Metadata } from "next"

import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { OrganizationsClient } from "./organizations-client"

export const metadata: Metadata = { title: "Organizations" }

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    sort?: string
    dir?: string
    new?: string
  }>
}) {
  const agent = await requireAgent()
  const sp = await searchParams
  const q = sp.q?.trim().slice(0, 100) ?? ""
  const sort = sp.sort === "name" ? "name" : "updated"
  const dir: "asc" | "desc" = sp.dir === "asc" ? "asc" : "desc"

  const empty = await isEmptyPreview()
  const rows = empty
    ? []
    : await prisma.organization.findMany({
        where: {
          workspaceId: agent.workspaceId,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { domain: { contains: q, mode: "insensitive" } },
                  { tags: { has: q.toLowerCase() } },
                ],
              }
            : {}),
        },
        include: {
          _count: { select: { requesters: true } },
        },
        orderBy: sort === "name" ? { name: dir } : { updatedAt: dir },
      })

  const organizations = rows.map((o) => ({
    id: o.id,
    name: o.name,
    domain: o.domain,
    tags: o.tags,
    notes: o.notes,
    memberCount: o._count.requesters,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  }))

  return (
    <OrganizationsClient
      organizations={organizations}
      q={q}
      sort={sort}
      dir={dir}
      openNew={sp.new === "1"}
    />
  )
}
