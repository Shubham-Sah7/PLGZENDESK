"use server"

import { revalidatePath } from "next/cache"

import { formatBytes, MAX_FILE_BYTES, MAX_FILES } from "@/lib/attachments"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
} from "@/lib/generated/prisma/enums"

const STATUSES: TicketStatus[] = [
  "NEW",
  "OPEN",
  "PENDING",
  "ON_HOLD",
  "SOLVED",
  "CLOSED",
]
const PRIORITIES: TicketPriority[] = ["LOW", "NORMAL", "HIGH", "URGENT"]
const TYPES: TicketType[] = ["QUESTION", "INCIDENT", "PROBLEM", "TASK"]
const CATEGORIES: TicketCategory[] = [
  "IT",
  "HR",
  "FACILITIES",
  "FINANCE",
  "OTHER",
]

type Result = { error: string } | { ok: true; number?: number }

function cleanTags(tags: string[]) {
  return [
    ...new Set(
      tags
        .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-"))
        .filter(Boolean)
    ),
  ].slice(0, 12)
}

async function nextNumber(workspaceId: string) {
  const ws = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { nextTicketNumber: { increment: 1 } },
    select: { nextTicketNumber: true },
  })
  return ws.nextTicketNumber - 1
}

export async function createTicket(input: {
  subject: string
  body: string
  requesterId: string
  priority: TicketPriority
  type: TicketType
  category: TicketCategory
  assignToMe: boolean
}): Promise<Result> {
  const agent = await requireAgent()
  const subject = input.subject?.trim().slice(0, 200)
  const body = input.body?.trim().slice(0, 10_000)
  if (!subject) return { error: "Add a subject." }
  if (!body) return { error: "Describe the request." }
  if (
    !PRIORITIES.includes(input.priority) ||
    !TYPES.includes(input.type) ||
    !CATEGORIES.includes(input.category)
  )
    return { error: "Invalid ticket fields." }

  const requester = await prisma.requester.findFirst({
    where: { id: input.requesterId, workspaceId: agent.workspaceId },
  })
  if (!requester) return { error: "Choose who the ticket is for." }

  const number = await nextNumber(agent.workspaceId)
  await prisma.ticket.create({
    data: {
      workspaceId: agent.workspaceId,
      number,
      subject,
      priority: input.priority,
      type: input.type,
      category: input.category,
      channel: "WEB",
      status: input.assignToMe ? "OPEN" : "NEW",
      requesterId: requester.id,
      assigneeId: input.assignToMe ? agent.id : null,
      tags: [],
      messages: {
        create: { authorType: "REQUESTER", requesterId: requester.id, body },
      },
    },
  })

  revalidatePath("/agent", "layout")
  return { ok: true, number }
}

export async function updateTicket(
  ticketId: string,
  patch: {
    status?: TicketStatus
    priority?: TicketPriority
    type?: TicketType
    category?: TicketCategory
    assigneeId?: string | null
    tags?: string[]
  }
): Promise<Result> {
  const agent = await requireAgent()
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId: agent.workspaceId },
  })
  if (!ticket) return { error: "Ticket not found." }

  const data: Parameters<typeof prisma.ticket.update>[0]["data"] = {}
  const changes: string[] = []

  if (
    patch.status &&
    STATUSES.includes(patch.status) &&
    patch.status !== ticket.status
  ) {
    data.status = patch.status
    const solved = patch.status === "SOLVED" || patch.status === "CLOSED"
    data.solvedAt = solved ? (ticket.solvedAt ?? new Date()) : null
    changes.push(`status to ${patch.status.toLowerCase().replace("_", "-")}`)
  }
  if (
    patch.priority &&
    PRIORITIES.includes(patch.priority) &&
    patch.priority !== ticket.priority
  ) {
    data.priority = patch.priority
    changes.push(`priority to ${patch.priority.toLowerCase()}`)
  }
  if (patch.type && TYPES.includes(patch.type)) data.type = patch.type
  if (patch.category && CATEGORIES.includes(patch.category))
    data.category = patch.category
  if (patch.tags) data.tags = cleanTags(patch.tags)

  if (
    patch.assigneeId !== undefined &&
    patch.assigneeId !== ticket.assigneeId
  ) {
    if (patch.assigneeId === null) {
      data.assignee = { disconnect: true }
      changes.push("unassigned")
    } else {
      const assignee = await prisma.agent.findFirst({
        where: { id: patch.assigneeId, workspaceId: agent.workspaceId },
      })
      if (!assignee) return { error: "That teammate isn't in this workspace." }
      data.assignee = { connect: { id: assignee.id } }
      if (ticket.status === "NEW" && !data.status) data.status = "OPEN"
      changes.push(`assigned to ${assignee.name}`)
    }
  }

  await prisma.ticket.update({ where: { id: ticket.id }, data })
  if (changes.length) {
    await prisma.message.create({
      data: {
        ticketId: ticket.id,
        authorType: "SYSTEM",
        agentId: agent.id,
        body: `${agent.name} changed ${changes.join(", ")}`,
      },
    })
  }

  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function replyToTicket(
  ticketId: string,
  input: {
    body: string
    internal: boolean
    status: TicketStatus
    macroId?: string | null
  },
  files?: FormData
): Promise<Result> {
  const agent = await requireAgent()
  const body = input.body?.trim().slice(0, 10_000)
  if (!body) return { error: "Write a message first." }
  if (!STATUSES.includes(input.status)) return { error: "Invalid status." }

  const uploads = (files?.getAll("files") ?? []).filter(
    (f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f
  )
  if (uploads.length > MAX_FILES)
    return { error: `Attach up to ${MAX_FILES} files.` }
  for (const f of uploads) {
    if (f.size > MAX_FILE_BYTES)
      return { error: `${f.name} is over ${formatBytes(MAX_FILE_BYTES)}.` }
  }

  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId: agent.workspaceId },
  })
  if (!ticket) return { error: "Ticket not found." }

  const macro = input.macroId
    ? await prisma.macro.findFirst({
        where: { id: input.macroId, workspaceId: agent.workspaceId },
        select: { id: true, addTags: true },
      })
    : null

  const attachments = await Promise.all(
    uploads.map(async (f) => ({
      filename: f.name.slice(0, 200) || "file",
      contentType: f.type || "application/octet-stream",
      size: f.size,
      data: new Uint8Array(await f.arrayBuffer()),
    }))
  )

  const solved = input.status === "SOLVED" || input.status === "CLOSED"
  await prisma.$transaction([
    prisma.message.create({
      data: {
        ticketId: ticket.id,
        authorType: "AGENT",
        agentId: agent.id,
        body,
        isInternal: input.internal,
        attachments: attachments.length ? { create: attachments } : undefined,
      },
    }),
    prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: input.status,
        solvedAt: solved ? (ticket.solvedAt ?? new Date()) : null,
        // Replying to an unassigned ticket takes ownership of it.
        assigneeId: ticket.assigneeId ?? agent.id,
        tags: macro
          ? [...new Set([...ticket.tags, ...macro.addTags])]
          : undefined,
      },
    }),
    ...(macro
      ? [
          prisma.macro.update({
            where: { id: macro.id },
            data: { uses: { increment: 1 } },
          }),
        ]
      : []),
  ])

  revalidatePath("/agent", "layout")
  return { ok: true }
}

/** Merge this ticket into another: messages move, this one closes. */
export async function mergeTicket(
  sourceId: string,
  targetNumber: number
): Promise<Result | { ok: true; number: number }> {
  const agent = await requireAgent()
  const [source, target] = await Promise.all([
    prisma.ticket.findFirst({
      where: { id: sourceId, workspaceId: agent.workspaceId, deletedAt: null },
    }),
    prisma.ticket.findFirst({
      where: {
        workspaceId: agent.workspaceId,
        number: Number(targetNumber),
        deletedAt: null,
      },
    }),
  ])
  if (!source) return { error: "Ticket not found." }
  if (!target) return { error: `There's no ticket #${targetNumber}.` }
  if (target.id === source.id)
    return { error: "Pick a different ticket to merge into." }
  if (source.mergedIntoId) return { error: "This ticket was already merged." }
  if (target.mergedIntoId)
    return {
      error: `#${target.number} was itself merged. Pick the ticket it was merged into.`,
    }

  await prisma.$transaction([
    prisma.message.updateMany({
      where: { ticketId: source.id },
      data: { ticketId: target.id },
    }),
    prisma.message.create({
      data: {
        ticketId: target.id,
        authorType: "SYSTEM",
        body: `#${source.number} “${source.subject}” was merged into this ticket by ${agent.name}`,
      },
    }),
    prisma.message.create({
      data: {
        ticketId: source.id,
        authorType: "SYSTEM",
        body: `Merged into #${target.number} by ${agent.name}`,
      },
    }),
    prisma.ticket.update({
      where: { id: target.id },
      data: {
        tags: [...new Set([...target.tags, ...source.tags])],
        status:
          target.status === "SOLVED" || target.status === "CLOSED"
            ? "OPEN"
            : undefined,
        solvedAt:
          target.status === "SOLVED" || target.status === "CLOSED"
            ? null
            : undefined,
      },
    }),
    prisma.ticket.update({
      where: { id: source.id },
      data: {
        status: "CLOSED",
        solvedAt: source.solvedAt ?? new Date(),
        mergedIntoId: target.id,
        tags: [...new Set([...source.tags, "merged"])],
      },
    }),
  ])

  revalidatePath("/agent", "layout")
  return { ok: true, number: target.number }
}

export type BulkTicketAction =
  | "OPEN"
  | "PENDING"
  | "SOLVED"
  | "ASSIGN_ME"
  | "UNASSIGN"
  | "SUSPEND"
  | "RESTORE"
  | "DELETE"

export async function bulkUpdateTickets(
  ticketIds: string[],
  action: BulkTicketAction
): Promise<Result> {
  const agent = await requireAgent()
  const ids = [...new Set(ticketIds)].slice(0, 100)
  if (!ids.length) return { error: "Select at least one ticket first." }

  const where = { id: { in: ids }, workspaceId: agent.workspaceId }
  const now = new Date()

  switch (action) {
    case "OPEN":
      await prisma.ticket.updateMany({
        where,
        data: { status: "OPEN", solvedAt: null },
      })
      break
    case "PENDING":
      await prisma.ticket.updateMany({
        where,
        data: { status: "PENDING", solvedAt: null },
      })
      break
    case "SOLVED":
      await prisma.ticket.updateMany({
        where,
        data: { status: "SOLVED", solvedAt: now },
      })
      break
    case "ASSIGN_ME":
      await prisma.ticket.updateMany({ where, data: { assigneeId: agent.id } })
      break
    case "UNASSIGN":
      await prisma.ticket.updateMany({ where, data: { assigneeId: null } })
      break
    case "SUSPEND":
      await prisma.ticket.updateMany({ where, data: { suspended: true } })
      break
    case "RESTORE":
      await prisma.ticket.updateMany({
        where,
        data: { suspended: false, deletedAt: null },
      })
      break
    case "DELETE":
      await prisma.ticket.updateMany({ where, data: { deletedAt: now } })
      break
  }

  revalidatePath("/agent", "layout")
  return { ok: true }
}
