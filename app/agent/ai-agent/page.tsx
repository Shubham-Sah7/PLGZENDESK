import type { Metadata } from "next"
import Link from "next/link"
import {
  BookOpenIcon,
  CheckCircle2Icon,
  MessageSquareTextIcon,
  MessagesSquareIcon,
  WorkflowIcon,
} from "lucide-react"

import { PageHeader } from "@/components/relay/page-header"
import { StatCard } from "@/components/relay/stat-card"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { AiAgentSettings } from "./ai-agent-settings"
import { Playground } from "./playground"

export const metadata: Metadata = { title: "AI agent" }

export default async function AiAgentPage() {
  const agent = await requireAgent()
  const workspaceId = agent.workspaceId
  const empty = await isEmptyPreview()
  const [aiAgent, rawPublishedArticles, rawLiveFlows, rawDraftFlows] =
    await Promise.all([
      prisma.aiAgent.findUniqueOrThrow({ where: { workspaceId } }),
      prisma.knowledgeArticle.count({
        where: { workspaceId, published: true },
      }),
      prisma.actionFlow.count({ where: { workspaceId, status: "LIVE" } }),
      prisma.actionFlow.count({ where: { workspaceId, status: "DRAFT" } }),
    ])
  const conversations = empty ? 0 : aiAgent.conversations
  const resolved = empty ? 0 : aiAgent.resolved
  const publishedArticles = empty ? 0 : rawPublishedArticles
  const liveFlows = empty ? 0 : rawLiveFlows
  const draftFlows = empty ? 0 : rawDraftFlows
  const rate = conversations ? Math.round((resolved / conversations) * 100) : 0

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <MessageSquareTextIcon className="size-6 text-primary" />{" "}
            {aiAgent.name}
          </span>
        }
        description="Shape how your AI agent talks, what it knows, and when it hands off. Test every change before employees see it."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Conversations"
          value={conversations}
          icon={MessagesSquareIcon}
        />
        <StatCard
          label="Resolution rate"
          value={`${rate}%`}
          icon={CheckCircle2Icon}
          hint={`${resolved} resolved`}
        />
        <StatCard
          label="Knowledge sources"
          value={publishedArticles}
          icon={BookOpenIcon}
          hint={
            <Link
              href="/agent/knowledge"
              className="text-primary hover:underline"
            >
              Manage articles
            </Link>
          }
        />
        <StatCard
          label="Live Action Flows"
          value={liveFlows}
          icon={WorkflowIcon}
          hint={
            <Link href="/agent/flows" className="text-primary hover:underline">
              {draftFlows} in draft
            </Link>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <AiAgentSettings
          initial={{
            name: aiAgent.name,
            tone: aiAgent.tone,
            greeting: aiAgent.greeting,
            escalationMessage: aiAgent.escalationMessage,
            enabled: aiAgent.enabled,
            useKnowledge: aiAgent.useKnowledge,
            useFlows: aiAgent.useFlows,
          }}
        />
        <Playground
          aiName={aiAgent.name}
          greeting={aiAgent.greeting}
          hasDrafts={draftFlows > 0}
        />
      </div>
    </div>
  )
}
