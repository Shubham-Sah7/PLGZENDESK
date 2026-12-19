import { AgentShell } from "@/components/relay/agent-shell"
import { getActivation } from "@/lib/activation"
import { UNSOLVED_STATUSES } from "@/lib/constants"
import { getPreviewState } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"

export default async function AgentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const agent = await requireAgent()
  const previewState = await getPreviewState()
  const empty = previewState === "empty"

  const [unsolved, activation, recentMessages] = empty
    ? [0, await getActivation(agent.workspaceId), []]
    : await Promise.all([
        prisma.ticket.count({
          where: {
            workspaceId: agent.workspaceId,
            assigneeId: agent.id,
            suspended: false,
            deletedAt: null,
            status: { in: UNSOLVED_STATUSES },
          },
        }),
        getActivation(agent.workspaceId),
        prisma.message.findMany({
          where: {
            ticket: { workspaceId: agent.workspaceId, deletedAt: null },
            isInternal: false,
          },
          include: { ticket: { select: { number: true, subject: true } } },
          orderBy: { createdAt: "desc" },
          take: 6,
        }),
      ])

  const recentUpdates = recentMessages.map((m) => ({
    id: m.id,
    ticketNumber: m.ticket.number,
    subject: m.ticket.subject,
    body: m.body,
    createdAt: m.createdAt,
  }))

  return (
    <AgentShell
      workspaceName={agent.workspace.name}
      agentName={agent.name}
      agentEmail={agent.email}
      unsolvedCount={unsolved}
      trialEndsAt={agent.workspace.trialEndsAt}
      plan={agent.workspace.plan}
      previewState={previewState}
      activation={activation}
      recentUpdates={recentUpdates}
    >
      {children}
    </AgentShell>
  )
}
