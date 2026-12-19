"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"

import {
  ensureFilledWorkspace,
  isEmptyPreview,
  PREVIEW_COOKIE,
  type PreviewState,
} from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"

export type GlobalSearchResults = {
  tickets: { id: string; number: number; subject: string; status: string }[]
  customers: { id: string; name: string; email: string }[]
  organizations: { id: string; name: string; domain: string | null }[]
}

export async function setPreviewMode(
  mode: PreviewState
): Promise<{ ok: true; mode: PreviewState }> {
  const agent = await requireAgent()
  const store = await cookies()
  store.set(PREVIEW_COOKIE, mode, {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
  })

  if (mode === "filled") {
    await ensureFilledWorkspace(agent.workspaceId, agent.id)
  }

  revalidatePath("/agent", "layout")
  return { ok: true, mode }
}

export async function searchWorkspace(
  rawQuery: string
): Promise<GlobalSearchResults> {
  const agent = await requireAgent()
  if (await isEmptyPreview()) {
    return { tickets: [], customers: [], organizations: [] }
  }

  const q = rawQuery.trim().slice(0, 80)
  const numberQuery = /^#?\d+$/.test(q)
    ? Number.parseInt(q.replace("#", ""), 10)
    : null

  const [tickets, customers, organizations] = await Promise.all([
    prisma.ticket.findMany({
      where: {
        workspaceId: agent.workspaceId,
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { subject: { contains: q, mode: "insensitive" } },
                { requester: { name: { contains: q, mode: "insensitive" } } },
                ...(numberQuery ? [{ number: numberQuery }] : []),
              ],
            }
          : {}),
      },
      select: { id: true, number: true, subject: true, status: true },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.requester.findMany({
      where: {
        workspaceId: agent.workspaceId,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
      take: 5,
    }),
    prisma.organization.findMany({
      where: {
        workspaceId: agent.workspaceId,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { domain: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: { id: true, name: true, domain: true },
      orderBy: { name: "asc" },
      take: 4,
    }),
  ])

  return { tickets, customers, organizations }
}
