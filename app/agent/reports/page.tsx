import type { Metadata } from "next"
import Link from "next/link"
import { eachDayOfInterval, format, startOfDay, subDays } from "date-fns"
import {
  CheckCircle2Icon,
  ClockIcon,
  InboxIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
} from "lucide-react"

import { PageHeader } from "@/components/relay/page-header"
import { StatCard } from "@/components/relay/stat-card"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CATEGORY_LABEL, CHANNEL_LABEL } from "@/lib/constants"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { BreakdownChart, VolumeChart } from "./charts"

export const metadata: Metadata = { title: "Reports" }

export default async function ReportsPage() {
  const agent = await requireAgent()
  const empty = await isEmptyPreview()
  const since = startOfDay(subDays(new Date(), 13))
  const tickets = empty
    ? []
    : await prisma.ticket.findMany({
        where: { workspaceId: agent.workspaceId, createdAt: { gte: since } },
        select: {
          id: true,
          number: true,
          subject: true,
          createdAt: true,
          solvedAt: true,
          aiResolved: true,
          category: true,
          channel: true,
          tags: true,
        },
      })

  const days = eachDayOfInterval({ start: since, end: new Date() })
  const volume = days.map((d) => {
    const key = format(d, "yyyy-MM-dd")
    const sameDay = (x: Date | null) =>
      x !== null && format(x, "yyyy-MM-dd") === key
    return {
      day: format(d, "MMM d"),
      created: tickets.filter((t) => sameDay(t.createdAt)).length,
      ai: tickets.filter((t) => t.aiResolved && sameDay(t.solvedAt)).length,
      agents: tickets.filter((t) => !t.aiResolved && sameDay(t.solvedAt))
        .length,
    }
  })

  const solved = tickets.filter((t) => t.solvedAt)
  const aiSolved = solved.filter((t) => t.aiResolved).length
  const humanSolved = solved.filter((t) => !t.aiResolved)
  const avgHours = humanSolved.length
    ? humanSolved.reduce(
        (sum, t) => sum + (t.solvedAt!.getTime() - t.createdAt.getTime()),
        0
      ) /
      humanSolved.length /
      3_600_000
    : 0

  const byCategory = Object.entries(CATEGORY_LABEL)
    .map(([k, label]) => ({
      name: label,
      value: tickets.filter((t) => t.category === k).length,
    }))
    .filter((r) => r.value > 0)
  const byChannel = Object.entries(CHANNEL_LABEL)
    .map(([k, label]) => ({
      name: label,
      value: tickets.filter((t) => t.channel === k).length,
    }))
    .filter((r) => r.value > 0)

  // Requests the AI agent saw but couldn't resolve: the clearest signal for what to automate next.
  const gaps = tickets
    .filter(
      (t) =>
        (t.channel === "AI_AGENT" || t.tags.includes("ai-handoff")) &&
        !t.aiResolved
    )
    .slice(0, 6)

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Reports"
        description="Last 14 days across every channel."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Tickets created"
          value={tickets.length}
          icon={InboxIcon}
        />
        <StatCard
          label="Solved"
          value={solved.length}
          icon={CheckCircle2Icon}
        />
        <StatCard
          label="AI resolution rate"
          value={`${solved.length ? Math.round((aiSolved / solved.length) * 100) : 0}%`}
          icon={MessageSquareTextIcon}
          hint={`${aiSolved} of ${solved.length} solved by the AI agent`}
        />
        <StatCard
          label="Avg. agent resolution"
          value={`${avgHours.toFixed(1)}h`}
          icon={ClockIcon}
          hint="Human-solved tickets"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Volume and resolutions</CardTitle>
          <CardDescription>
            New tickets vs. tickets solved by the AI agent and by your team
          </CardDescription>
        </CardHeader>
        <CardContent>
          <VolumeChart data={volume} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>By category</CardTitle>
          </CardHeader>
          <CardContent>
            <BreakdownChart data={byCategory} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>By channel</CardTitle>
          </CardHeader>
          <CardContent>
            <BreakdownChart data={byChannel} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecksIcon className="size-4 text-amber-500" /> Automation
              opportunities
            </CardTitle>
            <CardDescription>
              Requests the AI agent handed off. Cover them with an article or
              flow.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {gaps.length ? (
              <ul className="space-y-2 text-sm">
                {gaps.map((g) => (
                  <li
                    key={g.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <Link
                      href={`/agent/tickets/${g.number}`}
                      className="truncate hover:underline"
                    >
                      {g.subject}
                    </Link>
                    <Link
                      href="/agent/knowledge"
                      className="shrink-0 text-xs text-primary hover:underline"
                    >
                      Add article
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                No hand-offs in this period. Try asking the AI agent something
                it doesn&apos;t know in the{" "}
                <Link href="/agent/ai-agent" className="text-primary underline">
                  playground
                </Link>
                .
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
