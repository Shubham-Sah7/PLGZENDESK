import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { parseSteps } from "@/lib/flows"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { FlowEditor } from "./flow-editor"

export const metadata: Metadata = { title: "Edit Action Flow" }

export default async function FlowPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const agent = await requireAgent()
  const { id } = await params
  if (id === "first") {
    const first = await prisma.actionFlow.findFirst({
      where: { workspaceId: agent.workspaceId },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    })
    redirect(first ? `/agent/flows/${first.id}` : "/agent/flows")
  }
  const [flow, aiAgent] = await Promise.all([
    prisma.actionFlow.findFirst({
      where: { id, workspaceId: agent.workspaceId },
    }),
    prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
  ])
  if (!flow) notFound()

  return (
    <FlowEditor
      key={flow.updatedAt.toISOString()}
      flow={{
        id: flow.id,
        name: flow.name,
        description: flow.description,
        category: flow.category,
        triggers: flow.triggers,
        steps: parseSteps(flow.steps),
        status: flow.status,
      }}
      ai={{
        name: aiAgent?.name ?? "AI agent",
        tone: aiAgent?.tone ?? "FRIENDLY",
        greeting: aiAgent?.greeting ?? "",
        escalationMessage:
          aiAgent?.escalationMessage ?? "Passing this to the team.",
      }}
    />
  )
}
