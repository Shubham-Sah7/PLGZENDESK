import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon, WorkflowIcon } from "lucide-react"

import { PageHeader } from "@/components/relay/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CATEGORY_LABEL } from "@/lib/constants"
import { FLOW_TEMPLATES, parseSteps } from "@/lib/flows"
import { timeAgo } from "@/lib/format"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { createFlow } from "./actions"

export const metadata: Metadata = { title: "Action Flows" }

export default async function FlowsPage() {
  const agent = await requireAgent()
  const empty = await isEmptyPreview()
  const flows = empty
    ? []
    : await prisma.actionFlow.findMany({
        where: { workspaceId: agent.workspaceId },
        orderBy: [{ status: "desc" }, { updatedAt: "desc" }],
      })
  const live = flows.filter((f) => f.status === "LIVE").length

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 md:p-8">
      <PageHeader
        title="Action Flows"
        description="Teach your AI agent to complete requests end to end: ask, look up, approve, and finish the job."
        actions={
          <form action={createFlow.bind(null, null)}>
            <Button type="submit">
              <PlusIcon /> New flow
            </Button>
          </form>
        }
      />

      {live === 0 && flows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/5 p-4 text-sm">
          <div className="flex items-center gap-3">
            <WorkflowIcon className="size-5 text-primary" />
            <span>
              <b>No flows are live yet.</b> Open a draft, check the steps in the
              preview, then publish it so your AI agent can use it.
            </span>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Your flows ({flows.length})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {flows.map((flow) => {
            const steps = parseSteps(flow.steps)
            return (
              <Link
                key={flow.id}
                href={`/agent/flows/${flow.id}`}
                className="group"
              >
                <Card className="h-full transition-colors group-hover:border-primary/50">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          flow.status === "LIVE" ? "default" : "secondary"
                        }
                      >
                        {flow.status === "LIVE" ? "Live" : "Draft"}
                      </Badge>
                      <Badge variant="outline">
                        {CATEGORY_LABEL[flow.category]}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{flow.name}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {flow.description || "No description"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {flow.triggers.length ? (
                      <span className="line-clamp-1">
                        Triggers: “{flow.triggers.join("”, “")}”
                      </span>
                    ) : (
                      <span>No triggers yet</span>
                    )}
                  </CardContent>
                  <CardFooter className="mt-auto justify-between text-xs text-muted-foreground">
                    <span>
                      {steps.length} {steps.length === 1 ? "step" : "steps"} ·{" "}
                      {flow.runs} runs
                    </span>
                    <span>Edited {timeAgo(flow.updatedAt)}</span>
                  </CardFooter>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Start from a template
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FLOW_TEMPLATES.map((t) => (
            <Card key={t.key} className="gap-3">
              <CardHeader>
                <Badge variant="outline" className="w-fit">
                  {CATEGORY_LABEL[t.category]}
                </Badge>
                <CardTitle className="mt-1 text-sm">{t.name}</CardTitle>
                <CardDescription className="text-xs">
                  {t.description}
                </CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <form action={createFlow.bind(null, t.key)} className="w-full">
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    Use template
                  </Button>
                </form>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
