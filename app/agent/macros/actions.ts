"use server"

import { revalidatePath } from "next/cache"

import { STARTER_MACROS } from "@/lib/macros"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { TicketStatus } from "@/lib/generated/prisma/enums"

type Result = { error: string } | { ok: true }
const SET_STATUSES: TicketStatus[] = ["OPEN", "PENDING", "ON_HOLD", "SOLVED"]

function clean(input: {
  title: string
  body: string
  setStatus: TicketStatus | null
  addTags: string[]
}) {
  const title = (input.title ?? "").trim().slice(0, 80)
  const body = (input.body ?? "").trim().slice(0, 5000)
  if (!title) return { error: "Give the macro a name." } as const
  if (!body) return { error: "Write the reply text." } as const
  const setStatus =
    input.setStatus && SET_STATUSES.includes(input.setStatus)
      ? input.setStatus
      : null
  const addTags = [
    ...new Set(
      (input.addTags ?? [])
        .map((t) =>
          t
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, "-")
        )
        .filter(Boolean)
    ),
  ].slice(0, 8)
  return { data: { title, body, setStatus, addTags } } as const
}

export async function saveMacro(
  id: string | null,
  input: {
    title: string
    body: string
    setStatus: TicketStatus | null
    addTags: string[]
  }
): Promise<Result> {
  const agent = await requireAgent()
  const c = clean(input)
  if (!c.data) return { error: c.error ?? "Invalid macro." }
  if (id) {
    const res = await prisma.macro.updateMany({
      where: { id, workspaceId: agent.workspaceId },
      data: c.data,
    })
    if (!res.count) return { error: "Macro not found." }
  } else {
    await prisma.macro.create({
      data: { ...c.data, workspaceId: agent.workspaceId },
    })
  }
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function deleteMacro(id: string): Promise<Result> {
  const agent = await requireAgent()
  await prisma.macro.deleteMany({
    where: { id, workspaceId: agent.workspaceId },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function addStarterMacros(): Promise<Result> {
  const agent = await requireAgent()
  const existing = await prisma.macro.findMany({
    where: { workspaceId: agent.workspaceId },
    select: { title: true },
  })
  const have = new Set(existing.map((m) => m.title))
  const toAdd = STARTER_MACROS.filter((m) => !have.has(m.title))
  if (toAdd.length) {
    await prisma.macro.createMany({
      data: toAdd.map((m) => ({ ...m, workspaceId: agent.workspaceId })),
    })
  }
  revalidatePath("/agent", "layout")
  return { ok: true }
}
