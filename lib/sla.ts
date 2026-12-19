import type { TicketPriority, TicketStatus } from "@/lib/generated/prisma/enums"

/** Reply-time targets, in hours, by priority. */
export const SLA_HOURS: Record<TicketPriority, number> = {
  URGENT: 1,
  HIGH: 4,
  NORMAL: 8,
  LOW: 24,
}

type SlaMessage = { authorType: string; isInternal: boolean; createdAt: Date }

export type SlaState = {
  kind: "first" | "next"
  dueAt: Date
  msLeft: number
  level: "ok" | "risk" | "breached"
  targetHours: number
}

/**
 * Works out the reply SLA the team is currently on the hook for: the first
 * reply, or the next reply after the requester wrote again. Returns null when
 * nobody is waiting on the team (solved, pending, or already answered).
 */
export function slaFor(
  ticket: {
    status: TicketStatus
    priority: TicketPriority
    createdAt: Date
  },
  messages: SlaMessage[],
  now = new Date()
): SlaState | null {
  if (
    ticket.status === "SOLVED" ||
    ticket.status === "CLOSED" ||
    ticket.status === "PENDING" ||
    ticket.status === "ON_HOLD"
  ) {
    return null
  }
  const sorted = [...messages].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  )
  const agentReplies = sorted.filter(
    (m) => m.authorType === "AGENT" && !m.isInternal
  )
  const lastAgent = agentReplies[agentReplies.length - 1]
  let waitingSince: Date
  let kind: SlaState["kind"]
  if (!lastAgent) {
    waitingSince = ticket.createdAt
    kind = "first"
  } else {
    const after = sorted.find(
      (m) =>
        m.authorType === "REQUESTER" &&
        m.createdAt.getTime() > lastAgent.createdAt.getTime()
    )
    if (!after) return null
    waitingSince = after.createdAt
    kind = "next"
  }
  const targetHours = SLA_HOURS[ticket.priority]
  const targetMs = targetHours * 3_600_000
  const dueAt = new Date(waitingSince.getTime() + targetMs)
  const msLeft = dueAt.getTime() - now.getTime()
  const level =
    msLeft < 0 ? "breached" : msLeft < targetMs * 0.25 ? "risk" : "ok"
  return { kind, dueAt, msLeft, level, targetHours }
}

export function formatSla(msLeft: number) {
  const abs = Math.abs(msLeft)
  const mins = Math.round(abs / 60_000)
  const text =
    mins < 60
      ? `${mins}m`
      : mins < 60 * 48
        ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}`
        : `${Math.round(mins / 1440)}d`
  return msLeft < 0 ? `-${text}` : text
}
