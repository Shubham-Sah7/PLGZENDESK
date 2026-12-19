import "server-only"

import { cookies } from "next/headers"
import { subDays, subHours } from "date-fns"

import { prisma } from "@/lib/prisma"

export const PREVIEW_COOKIE = "relay_preview_state"
export type PreviewState = "filled" | "empty"

export async function getPreviewState(): Promise<PreviewState> {
  const store = await cookies()
  return store.get(PREVIEW_COOKIE)?.value === "empty" ? "empty" : "filled"
}

export async function isEmptyPreview(): Promise<boolean> {
  return (await getPreviewState()) === "empty"
}

/**
 * Idempotently ensures a workspace has rich sample records across all screens
 * (Home, Views, Customers, Suspended users, Organizations, Channels, Flows, AI)
 * when switching to Filled preview mode.
 */
export async function ensureFilledWorkspace(
  workspaceId: string,
  agentId: string
) {
  const now = new Date()

  // 1. Ensure organizations exist
  const orgCount = await prisma.organization.count({ where: { workspaceId } })
  if (orgCount < 3) {
    const starterOrgs = [
      {
        name: "Acme Engineering",
        domain: "acme.io",
        tags: ["enterprise", "it"],
      },
      {
        name: "Northstar Design",
        domain: "northstar.design",
        tags: ["design", "vip"],
      },
      {
        name: "Vertex Operations",
        domain: "vertexops.com",
        tags: ["operations"],
      },
    ]
    for (const org of starterOrgs) {
      await prisma.organization.upsert({
        where: { workspaceId_name: { workspaceId, name: org.name } },
        update: {},
        create: {
          workspaceId,
          name: org.name,
          domain: org.domain,
          tags: org.tags,
        },
      })
    }
  }

  const orgs = await prisma.organization.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "asc" },
  })
  const primaryOrg = orgs[0]

  // 2. Enrich existing customers with tags/orgs/timezones + ensure a suspended user
  const requesters = await prisma.requester.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "asc" },
  })
  const timezones = [
    "(GMT+05:30) Chennai",
    "(GMT-08:00) Pacific Time",
    "(GMT+00:00) London",
    "(GMT+08:00) Singapore",
    "(GMT+01:00) Berlin",
  ]
  const sampleTags = [["vip"], ["engineering"], ["remote"], ["finance"], []]

  for (let i = 0; i < requesters.length; i++) {
    const r = requesters[i]!
    if (!r.organizationId || r.tags.length === 0) {
      await prisma.requester.update({
        where: { id: r.id },
        data: {
          organizationId:
            r.organizationId ?? orgs[i % Math.max(1, orgs.length)]?.id ?? null,
          tags: r.tags.length ? r.tags : sampleTags[i % sampleTags.length]!,
          timezone: r.timezone || timezones[i % timezones.length]!,
        },
      })
    }
  }

  const suspendedUsers = await prisma.requester.count({
    where: { workspaceId, suspended: true },
  })
  if (suspendedUsers === 0) {
    await prisma.requester.upsert({
      where: {
        workspaceId_email: {
          workspaceId,
          email: "liam.brooks@contractor.example.com",
        },
      },
      update: { suspended: true },
      create: {
        workspaceId,
        organizationId: primaryOrg?.id ?? null,
        name: "Liam Brooks",
        email: "liam.brooks@contractor.example.com",
        department: "Operations",
        title: "Contractor",
        location: "Austin",
        timezone: "(GMT-05:00) Eastern Time",
        tags: ["contractor", "offboarded"],
        suspended: true,
      },
    })
  }

  // 3. Ensure tickets exist across Suspended, Deleted, AI Agent, and Active queues
  const firstRequester = requesters[0]
  if (firstRequester) {
    const [suspendedCount, deletedCount, activeAssignedCount] =
      await Promise.all([
        prisma.ticket.count({
          where: { workspaceId, suspended: true, deletedAt: null },
        }),
        prisma.ticket.count({
          where: { workspaceId, deletedAt: { not: null } },
        }),
        prisma.ticket.count({
          where: {
            workspaceId,
            assigneeId: agentId,
            suspended: false,
            deletedAt: null,
            status: { in: ["NEW", "OPEN", "PENDING", "ON_HOLD"] },
          },
        }),
      ])

    let extraNeeded = 0
    if (suspendedCount === 0) extraNeeded++
    if (deletedCount === 0) extraNeeded++
    if (activeAssignedCount === 0) extraNeeded++

    if (extraNeeded > 0) {
      const ws = await prisma.workspace.update({
        where: { id: workspaceId },
        data: { nextTicketNumber: { increment: extraNeeded } },
        select: { nextTicketNumber: true },
      })
      let num = ws.nextTicketNumber - extraNeeded

      if (activeAssignedCount === 0) {
        await prisma.ticket.create({
          data: {
            workspaceId,
            number: num++,
            subject: "Need Okta SSO access for new design contractor",
            status: "OPEN",
            priority: "HIGH",
            type: "TASK",
            category: "IT",
            channel: "SLACK",
            tags: ["okta", "access-request"],
            requesterId: firstRequester.id,
            assigneeId: agentId,
            createdAt: subHours(now, 2),
            updatedAt: subHours(now, 1),
            messages: {
              create: [
                {
                  authorType: "REQUESTER",
                  requesterId: firstRequester.id,
                  body: "Can we provision Okta SSO + Figma seat before Monday's sprint kickoff?",
                  createdAt: subHours(now, 2),
                },
                {
                  authorType: "AGENT",
                  agentId,
                  body: "On it! Checking manager approval now and setting up the account.",
                  createdAt: subHours(now, 1),
                },
              ],
            },
          },
        })
      }

      if (suspendedCount === 0) {
        await prisma.ticket.create({
          data: {
            workspaceId,
            number: num++,
            subject: "Automated notice: Confirm your vendor gift voucher",
            status: "NEW",
            priority: "LOW",
            type: "QUESTION",
            category: "OTHER",
            channel: "EMAIL",
            tags: ["spam"],
            requesterId: firstRequester.id,
            suspended: true,
            createdAt: subDays(now, 1),
            updatedAt: subDays(now, 1),
            messages: {
              create: {
                authorType: "REQUESTER",
                requesterId: firstRequester.id,
                body: "Flagged automatically by inbound mail filter.",
                createdAt: subDays(now, 1),
              },
            },
          },
        })
      }

      if (deletedCount === 0) {
        await prisma.ticket.create({
          data: {
            workspaceId,
            number: num++,
            subject: "Duplicate staging webhook test ticket",
            status: "CLOSED",
            priority: "LOW",
            type: "TASK",
            category: "IT",
            channel: "WEB",
            tags: ["test"],
            requesterId: firstRequester.id,
            deletedAt: subDays(now, 2),
            solvedAt: subDays(now, 2),
            createdAt: subDays(now, 3),
            updatedAt: subDays(now, 2),
            messages: {
              create: {
                authorType: "REQUESTER",
                requesterId: firstRequester.id,
                body: "Test payload from webhook verification.",
                createdAt: subDays(now, 3),
              },
            },
          },
        })
      }
    }
  }

  // 4. Ensure at least 1 connected channel integration
  const integrationCount = await prisma.integration.count({
    where: { workspaceId },
  })
  if (integrationCount === 0) {
    await prisma.integration.create({
      data: {
        workspaceId,
        type: "SLACK",
        externalName: "acme-corp.slack.com",
        defaultChannel: "#it-help",
        aiAgentEnabled: true,
      },
    })
  }

  // 5. Ensure at least 1 live Action Flow
  const liveFlowCount = await prisma.actionFlow.count({
    where: { workspaceId, status: "LIVE" },
  })
  if (liveFlowCount === 0) {
    const firstFlow = await prisma.actionFlow.findFirst({
      where: { workspaceId },
      orderBy: { createdAt: "asc" },
    })
    if (firstFlow) {
      await prisma.actionFlow.update({
        where: { id: firstFlow.id },
        data: { status: "LIVE", runs: Math.max(firstFlow.runs, 14) },
      })
    }
  }

  // 6. Ensure AI agent metrics are populated
  const aiAgent = await prisma.aiAgent.findUnique({ where: { workspaceId } })
  if (aiAgent && aiAgent.conversations === 0) {
    await prisma.aiAgent.update({
      where: { id: aiAgent.id },
      data: { conversations: 18, resolved: 12 },
    })
  }
}
