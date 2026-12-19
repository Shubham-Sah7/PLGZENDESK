import "server-only"

import { cache } from "react"

import { prisma } from "@/lib/prisma"

export type ChecklistItem = {
  key: string
  title: string
  description: string
  href: string
  cta: string
  done: boolean
}

/**
 * The trial activation checklist. Each item is derived from real workspace
 * state, so it can't drift out of sync with what the admin actually did.
 */
export const getActivation = cache(async (workspaceId: string) => {
  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { onboardingCompletedAt: true, createdAt: true, aiTestedAt: true, preferredChannels: true },
  })
  const since = new Date((workspace.onboardingCompletedAt ?? workspace.createdAt).getTime() + 60_000)

  const [articles, liveFlows, integrations, replies, invited] = await Promise.all([
    prisma.knowledgeArticle.findMany({ where: { workspaceId }, select: { createdAt: true, updatedAt: true } }),
    prisma.actionFlow.count({ where: { workspaceId, status: "LIVE" } }),
    prisma.integration.count({ where: { workspaceId } }),
    prisma.message.count({
      where: { ticket: { workspaceId }, authorType: "AGENT", createdAt: { gt: since } },
    }),
    prisma.agent.count({ where: { workspaceId, createdAt: { gt: since } } }),
  ])

  const editedKnowledge = articles.some(
    (a) => a.createdAt > since || a.updatedAt.getTime() - a.createdAt.getTime() > 1000,
  )
  const prefersTeams = workspace.preferredChannels.includes("TEAMS") && !workspace.preferredChannels.includes("SLACK")

  const items: ChecklistItem[] = [
    {
      key: "workspace",
      title: "Create your workspace",
      description: "Your trial workspace is ready with starter content.",
      href: "/agent/home",
      cta: "Done",
      done: true,
    },
    {
      key: "test-ai",
      title: "Test your AI agent",
      description: "Ask it a question in the playground and see how it decides what to do.",
      href: "/agent/ai-agent",
      cta: "Open playground",
      done: workspace.aiTestedAt !== null,
    },
    {
      key: "knowledge",
      title: "Add or edit a knowledge article",
      description: "Your AI agent answers from published articles. Make them sound like you.",
      href: "/agent/knowledge",
      cta: "Review knowledge",
      done: editedKnowledge,
    },
    {
      key: "flow",
      title: "Publish an Action Flow",
      description: "Let the AI agent complete a request end to end, like a password reset.",
      href: "/agent/flows",
      cta: "Choose a flow",
      done: liveFlows > 0,
    },
    {
      key: "channel",
      title: prefersTeams ? "Deploy to Microsoft Teams" : "Deploy to Slack or Teams",
      description: "Meet employees where they already ask for help.",
      href: "/agent/channels",
      cta: "Connect a channel",
      done: integrations > 0,
    },
    {
      key: "reply",
      title: "Reply to a ticket",
      description: "Try the agent workspace: reply, add an internal note, or use an AI suggestion.",
      href: "/agent/tickets",
      cta: "Go to tickets",
      done: replies > 0,
    },
    {
      key: "invite",
      title: "Invite a teammate",
      description: "Service is a team sport. Add someone to share the queue.",
      href: "/agent/settings#team",
      cta: "Invite",
      done: invited > 0,
    },
  ]

  const completed = items.filter((i) => i.done).length
  return { items, completed, total: items.length, percent: Math.round((completed / items.length) * 100) }
})
