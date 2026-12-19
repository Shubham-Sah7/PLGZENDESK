import type { Metadata } from "next"

import { PlanPicker } from "@/app/agent/settings/plan-picker"
import { LayoutPicker } from "@/app/agent/settings/layout-picker"
import { PageHeader } from "@/components/relay/page-header"
import { PersonAvatar } from "@/components/relay/person-avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { daysLeft } from "@/lib/format"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import {
  InviteDialog,
  RemoveTeammateButton,
  WorkspaceNameForm,
} from "./settings-forms"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const agent = await requireAgent()
  const team = await prisma.agent.findMany({
    where: { workspaceId: agent.workspaceId },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  })
  const isAdmin = agent.role === "ADMIN"
  const days = daysLeft(agent.workspace.trialEndsAt)

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <PageHeader title="Settings" description="Workspace, team and plan." />

      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>
            {agent.workspace.subdomain}.relay.app
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WorkspaceNameForm
            initial={agent.workspace.name}
            disabled={!isAdmin}
          />
        </CardContent>
      </Card>

      <Card id="layout" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>Layout</CardTitle>
          <CardDescription>
            Choose how navigation is arranged. Saved on this device and applied
            instantly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LayoutPicker />
        </CardContent>
      </Card>

      <Card id="team" className="scroll-mt-24">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Team</CardTitle>
            <CardDescription>
              {agent.workspace.plan === "TRIAL"
                ? `${team.length} of 5 trial seats used`
                : `${team.length} ${team.length === 1 ? "agent" : "agents"}`}
            </CardDescription>
          </div>
          {isAdmin && (
            <InviteDialog
              seatsFull={agent.workspace.plan === "TRIAL" && team.length >= 5}
            />
          )}
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {team.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <PersonAvatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {m.name}{" "}
                    {m.id === agent.id && (
                      <span className="text-muted-foreground">(you)</span>
                    )}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {m.email}
                  </div>
                </div>
                <Badge variant={m.role === "ADMIN" ? "default" : "secondary"}>
                  {m.role === "ADMIN" ? "Admin" : "Agent"}
                </Badge>
                {isAdmin && m.id !== agent.id && (
                  <RemoveTeammateButton id={m.id} name={m.name} />
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card id="plan" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>Plan</CardTitle>
          <CardDescription>
            {agent.workspace.plan === "TEAM"
              ? "You're on the Team plan."
              : agent.workspace.plan === "ENTERPRISE"
                ? "You're on the Enterprise plan."
                : days > 0
                  ? `Free trial · ${days} ${days === 1 ? "day" : "days"} left`
                  : "Your trial has ended"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PlanPicker
            current={agent.workspace.plan}
            agentCount={team.length}
            isAdmin={isAdmin}
          />
        </CardContent>
      </Card>
    </div>
  )
}
