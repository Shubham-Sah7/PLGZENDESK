"use server"

import { revalidatePath } from "next/cache"

import { respond, type EngineResult, type FlowState } from "@/lib/ai-engine"
import { parseSteps } from "@/lib/flows"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"

export type EmployeeChannel = "SLACK" | "TEAMS" | "WEB"
const CHANNELS: EmployeeChannel[] = ["SLACK", "TEAMS", "WEB"]

type TranscriptLine = { from: "employee" | "ai"; text: string }

async function loadRequester(workspaceId: string, requesterId: string) {
  return prisma.requester.findFirst({
    where: { id: requesterId, workspaceId, suspended: false },
    select: { id: true, name: true },
  })
}

async function openTicket(opts: {
  workspaceId: string
  requesterId: string
  channel: EmployeeChannel
  transcript: TranscriptLine[]
  aiHandled: boolean
}) {
  const lines = opts.transcript.filter((l) => l.text.trim()).slice(-30)
  const first = lines.find((l) => l.from === "employee")?.text.trim()
  if (!first) return null

  const ws = await prisma.workspace.update({
    where: { id: opts.workspaceId },
    data: { nextTicketNumber: { increment: 1 } },
    select: { nextTicketNumber: true },
  })
  const number = ws.nextTicketNumber - 1
  await prisma.ticket.create({
    data: {
      workspaceId: opts.workspaceId,
      number,
      subject: first.slice(0, 120),
      status: "NEW",
      channel: opts.channel,
      tags: opts.aiHandled ? ["ai-handoff"] : [],
      requesterId: opts.requesterId,
      messages: {
        create: lines.map((l, i) => ({
          authorType:
            l.from === "employee" ? ("REQUESTER" as const) : ("AI" as const),
          requesterId: l.from === "employee" ? opts.requesterId : null,
          body: l.text.slice(0, 5000),
          createdAt: new Date(Date.now() - (lines.length - i) * 1000),
        })),
      },
    },
  })
  return number
}

/**
 * One employee message. Before hand-off the AI agent answers using only
 * published knowledge and live Action Flows, exactly as employees would
 * experience it. After hand-off messages are added to the ticket.
 */
export async function employeeSend(input: {
  requesterId: string
  channel: EmployeeChannel
  message: string
  state: FlowState | null
  transcript: TranscriptLine[]
  ticketNumber: number | null
  isFirst: boolean
}): Promise<
  | { error: string }
  | { kind: "ticket-reply"; ticketNumber: number }
  | { kind: "ai"; result: EngineResult; ticketNumber: number | null }
  | { kind: "direct-ticket"; ticketNumber: number }
> {
  const agent = await requireAgent()
  const text = input.message?.trim().slice(0, 1000)
  if (!text) return { error: "Type a message." }
  if (!CHANNELS.includes(input.channel)) return { error: "Unknown channel." }
  const requester = await loadRequester(agent.workspaceId, input.requesterId)
  if (!requester) return { error: "Pick an employee to chat as." }

  if (input.ticketNumber) {
    const ticket = await prisma.ticket.findFirst({
      where: {
        workspaceId: agent.workspaceId,
        number: input.ticketNumber,
        requesterId: requester.id,
        deletedAt: null,
      },
      select: { id: true, status: true },
    })
    if (!ticket) return { error: "That ticket no longer exists." }
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status:
          ticket.status === "PENDING" || ticket.status === "SOLVED"
            ? "OPEN"
            : undefined,
        messages: {
          create: {
            authorType: "REQUESTER",
            requesterId: requester.id,
            body: text,
          },
        },
      },
    })
    revalidatePath("/agent", "layout")
    return { kind: "ticket-reply", ticketNumber: input.ticketNumber }
  }

  const [aiAgent, articles, flows] = await Promise.all([
    prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
    prisma.knowledgeArticle.findMany({
      where: { workspaceId: agent.workspaceId, published: true },
      select: { id: true, title: true, body: true },
    }),
    prisma.actionFlow.findMany({
      where: { workspaceId: agent.workspaceId, status: "LIVE" },
      select: { id: true, name: true, triggers: true, steps: true },
    }),
  ])

  const transcript = [...input.transcript, { from: "employee" as const, text }]

  // AI agent switched off: every message becomes a ticket for the team.
  if (!aiAgent || !aiAgent.enabled) {
    const number = await openTicket({
      workspaceId: agent.workspaceId,
      requesterId: requester.id,
      channel: input.channel,
      transcript,
      aiHandled: false,
    })
    revalidatePath("/agent", "layout")
    return number
      ? { kind: "direct-ticket", ticketNumber: number }
      : { error: "Couldn't create a ticket." }
  }

  const result = respond(text, input.state, aiAgent, {
    articles,
    flows: flows.map((f) => ({ ...f, steps: parseSteps(f.steps) })),
  })

  const writes: Promise<unknown>[] = []
  if (!agent.workspace.aiTestedAt) {
    writes.push(
      prisma.workspace.update({
        where: { id: agent.workspaceId },
        data: { aiTestedAt: new Date() },
      })
    )
  }
  if (input.isFirst) {
    writes.push(
      prisma.aiAgent.update({
        where: { workspaceId: agent.workspaceId },
        data: { conversations: { increment: 1 } },
      })
    )
  }
  if (result.outcome === "flow_completed" && input.state?.flowId) {
    writes.push(
      prisma.actionFlow.updateMany({
        where: { id: input.state.flowId, workspaceId: agent.workspaceId },
        data: { runs: { increment: 1 } },
      })
    )
  }
  await Promise.all(writes)

  let ticketNumber: number | null = null
  if (result.outcome === "escalated") {
    ticketNumber = await openTicket({
      workspaceId: agent.workspaceId,
      requesterId: requester.id,
      channel: input.channel,
      transcript: [
        ...transcript,
        {
          from: "ai",
          text: result.replies
            .map((r) =>
              r.kind === "text" || r.kind === "action" ? r.text : ""
            )
            .filter(Boolean)
            .join("\n"),
        },
      ],
      aiHandled: true,
    })
  }

  revalidatePath("/agent", "layout")
  return { kind: "ai", result, ticketNumber }
}

/** Employee says the answer helped: counts as an automated resolution. */
export async function employeeConfirmResolved(): Promise<{ ok: true }> {
  const agent = await requireAgent()
  await prisma.aiAgent.update({
    where: { workspaceId: agent.workspaceId },
    data: { resolved: { increment: 1 } },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

/** Employee asks for a person after an AI answer. */
export async function employeeRequestHuman(input: {
  requesterId: string
  channel: EmployeeChannel
  transcript: TranscriptLine[]
}): Promise<{ error: string } | { ticketNumber: number }> {
  const agent = await requireAgent()
  if (!CHANNELS.includes(input.channel)) return { error: "Unknown channel." }
  const requester = await loadRequester(agent.workspaceId, input.requesterId)
  if (!requester) return { error: "Pick an employee to chat as." }
  const number = await openTicket({
    workspaceId: agent.workspaceId,
    requesterId: requester.id,
    channel: input.channel,
    transcript: input.transcript,
    aiHandled: true,
  })
  if (!number) return { error: "Ask a question first." }
  revalidatePath("/agent", "layout")
  return { ticketNumber: number }
}

/** Public agent replies on a ticket, so the employee sees them arrive. */
export async function employeeTicketUpdates(ticketNumber: number): Promise<
  | { error: string }
  | {
      status: string
      replies: { id: string; author: string; body: string; at: string }[]
    }
> {
  const agent = await requireAgent()
  const ticket = await prisma.ticket.findFirst({
    where: { workspaceId: agent.workspaceId, number: ticketNumber },
    select: {
      status: true,
      messages: {
        where: { authorType: "AGENT", isInternal: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          body: true,
          createdAt: true,
          agent: { select: { name: true } },
        },
      },
    },
  })
  if (!ticket) return { error: "Ticket not found." }
  return {
    status: ticket.status,
    replies: ticket.messages.map((m) => ({
      id: m.id,
      author: m.agent?.name ?? "Support team",
      body: m.body,
      at: m.createdAt.toISOString(),
    })),
  }
}
