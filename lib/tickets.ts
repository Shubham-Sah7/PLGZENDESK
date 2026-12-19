import "server-only"

import { subDays } from "date-fns"

import { UNSOLVED_STATUSES, type TicketViewId } from "@/lib/constants"
import type { Prisma } from "@/lib/generated/prisma/client"

/** Intelligent-triage style views: unsolved tickets whose subject, tags or
 * requester messages match a topic or tone. */
function topicWhere(
  keywords: string[],
  tags: string[]
): Prisma.TicketWhereInput {
  return {
    OR: [
      ...keywords.map((k) => ({
        subject: { contains: k, mode: "insensitive" as const },
      })),
      { tags: { hasSome: tags } },
      {
        messages: {
          some: {
            authorType: "REQUESTER" as const,
            OR: keywords.map((k) => ({
              body: { contains: k, mode: "insensitive" as const },
            })),
          },
        },
      },
    ],
  }
}

const SOFTWARE = [
  "vpn",
  "jira",
  "zoom",
  "slack",
  "figma",
  "install",
  "software",
  "connect",
  "access",
  "sync",
]
const ERRORS = [
  "error",
  "not working",
  "won't",
  "wont ",
  "offline",
  "slow",
  "fail",
  "crash",
  "stuck",
  "broken",
]
const LOGIN = [
  "login",
  "log in",
  "password",
  "locked out",
  "locked",
  "sign in",
  "okta",
  "mfa",
  "2fa",
]
const NEGATIVE = [
  "frustrat",
  "unacceptable",
  "angry",
  "annoy",
  "asap",
  "urgent",
  "still not",
  "please help",
  "terrible",
  "worst",
]

export function viewWhere(
  view: TicketViewId,
  workspaceId: string,
  agentId: string
): Prisma.TicketWhereInput {
  const active = { workspaceId, suspended: false, deletedAt: null }
  switch (view) {
    case "your-unsolved":
      return {
        ...active,
        assigneeId: agentId,
        status: { in: UNSOLVED_STATUSES },
      }
    case "unassigned":
      return { ...active, assigneeId: null, status: { in: UNSOLVED_STATUSES } }
    case "ai-resolved":
      return { ...active, OR: [{ aiResolved: true }, { channel: "AI_AGENT" }] }
    case "all-unsolved":
      return { ...active, status: { in: UNSOLVED_STATUSES } }
    case "pending":
      return { ...active, status: "PENDING" }
    case "recently-solved":
      return {
        ...active,
        status: { in: ["SOLVED", "CLOSED"] },
        solvedAt: { gte: subDays(new Date(), 7) },
      }
    case "software-connection":
      return {
        ...active,
        status: { in: UNSOLVED_STATUSES },
        ...topicWhere(SOFTWARE, [
          "vpn",
          "network",
          "jira",
          "figma",
          "access-request",
          "software",
        ]),
      }
    case "generic-error":
      return {
        ...active,
        status: { in: UNSOLVED_STATUSES },
        ...topicWhere(ERRORS, ["error", "performance", "hardware"]),
      }
    case "login-issues":
      return {
        ...active,
        status: { in: UNSOLVED_STATUSES },
        ...topicWhere(LOGIN, ["okta", "password", "login"]),
      }
    case "negative-sentiment":
      return {
        ...active,
        status: { in: UNSOLVED_STATUSES },
        OR: [
          { priority: "URGENT" },
          ...(topicWhere(NEGATIVE, ["negative-sentiment"]).OR ?? []),
        ],
      }
    case "all":
      return active
    case "suspended":
      return { workspaceId, suspended: true, deletedAt: null }
    case "deleted":
      return { workspaceId, deletedAt: { not: null } }
  }
}
