import type { Metadata } from "next"

import { EmailGlyph, WebPortalGlyph } from "@/components/relay/glyphs"
import { PageHeader } from "@/components/relay/page-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { ChannelCard } from "./channel-card"
import { CopyField } from "./copy-field"

export const metadata: Metadata = { title: "Channels" }

export default async function ChannelsPage() {
  const agent = await requireAgent()
  const empty = await isEmptyPreview()
  const [integrations, aiAgent] = await Promise.all([
    empty
      ? Promise.resolve([])
      : prisma.integration.findMany({
          where: { workspaceId: agent.workspaceId },
        }),
    prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
  ])
  const slack = integrations.find((i) => i.type === "SLACK") ?? null
  const teams = integrations.find((i) => i.type === "TEAMS") ?? null
  const preferred = agent.workspace.preferredChannels
  const subdomain = agent.workspace.subdomain
  const serialize = (i: typeof slack) =>
    i
      ? {
          externalName: i.externalName,
          defaultChannel: i.defaultChannel,
          aiAgentEnabled: i.aiAgentEnabled,
          connectedAt: i.connectedAt.toISOString(),
        }
      : null

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Channels"
        description="Deploy your AI agent where employees already ask for help. Anything it can't solve lands in your ticket queue."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <ChannelCard
          type="SLACK"
          integration={serialize(slack)}
          recommended={preferred.includes("SLACK")}
          aiName={aiAgent?.name ?? "AI agent"}
          isAdmin={agent.role === "ADMIN"}
        />
        <ChannelCard
          type="TEAMS"
          integration={serialize(teams)}
          recommended={preferred.includes("TEAMS")}
          aiName={aiAgent?.name ?? "AI agent"}
          isAdmin={agent.role === "ADMIN"}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg border bg-white dark:bg-zinc-900">
                <EmailGlyph className="size-5" />
              </span>
              Email
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                Active
              </span>
            </CardTitle>
            <CardDescription>
              Emails to this address become tickets automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CopyField
              value={`help@${subdomain}.relay.app`}
              label="Support address"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg border bg-white dark:bg-zinc-900">
                <WebPortalGlyph className="size-5" />
              </span>
              Web portal
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                Active
              </span>
            </CardTitle>
            <CardDescription>
              Share the link on your intranet so employees can chat with the AI
              agent.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CopyField
              value={`https://${subdomain}.relay.app/help`}
              label="Portal link"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
