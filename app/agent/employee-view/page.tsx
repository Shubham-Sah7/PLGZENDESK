import type { Metadata } from "next"

import { PageHeader } from "@/components/relay/page-header"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { EmployeeView } from "./employee-view"

export const metadata: Metadata = { title: "Employee view" }

export default async function EmployeeViewPage() {
  const agent = await requireAgent()
  const [requesters, aiAgent, integrations, liveFlows, articles] =
    await Promise.all([
      prisma.requester.findMany({
        where: {
          workspaceId: agent.workspaceId,
          suspended: false,
          NOT: { email: agent.email },
        },
        orderBy: { name: "asc" },
        take: 50,
        select: { id: true, name: true, title: true, department: true },
      }),
      prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
      prisma.integration.findMany({
        where: { workspaceId: agent.workspaceId },
        select: { type: true, externalName: true, defaultChannel: true },
      }),
      prisma.actionFlow.count({
        where: { workspaceId: agent.workspaceId, status: "LIVE" },
      }),
      prisma.knowledgeArticle.count({
        where: { workspaceId: agent.workspaceId, published: true },
      }),
    ])

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Employee view"
        description="See exactly what employees experience when they ask for help in Slack, Teams or the web widget. Conversations here are real: hand-offs create tickets in your queue."
      />
      <EmployeeView
        requesters={requesters}
        aiName={aiAgent?.name ?? "Assistant"}
        greeting={aiAgent?.greeting ?? "Hi! Ask me anything about IT or HR."}
        aiEnabled={aiAgent?.enabled ?? false}
        workspaceName={agent.workspace.name}
        connected={integrations.map((i) => ({
          type: i.type,
          name: i.externalName,
          channel: i.defaultChannel,
        }))}
        liveFlows={liveFlows}
        articles={articles}
      />
    </div>
  )
}
