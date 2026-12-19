"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { FLOW_TEMPLATES, parseSteps, stepsFromTemplate, validateFlow } from "@/lib/flows"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { TicketCategory } from "@/lib/generated/prisma/enums"

const CATEGORIES: TicketCategory[] = ["IT", "HR", "FACILITIES", "FINANCE", "OTHER"]

async function findFlow(id: string, workspaceId: string) {
  return prisma.actionFlow.findFirst({ where: { id, workspaceId } })
}

export async function createFlow(templateKey: string | null) {
  const agent = await requireAgent()
  const template = templateKey ? FLOW_TEMPLATES.find((t) => t.key === templateKey) : undefined

  const flow = await prisma.actionFlow.create({
    data: {
      workspaceId: agent.workspaceId,
      name: template?.name ?? "Untitled flow",
      description: template?.description ?? "",
      category: template?.category ?? "IT",
      triggers: template?.triggers ?? [],
      steps: template ? stepsFromTemplate(template) : [],
      status: "DRAFT",
    },
  })
  revalidatePath("/agent", "layout")
  redirect(`/agent/flows/${flow.id}`)
}

export async function saveFlow(
  id: string,
  input: { name: string; description: string; category: TicketCategory; triggers: string[]; steps: unknown },
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  const flow = await findFlow(id, agent.workspaceId)
  if (!flow) return { error: "Flow not found." }

  const name = input.name?.trim().slice(0, 80) || "Untitled flow"
  const triggers = [...new Set((input.triggers ?? []).map((t) => t.trim().slice(0, 80)).filter(Boolean))].slice(0, 20)
  const steps = parseSteps(input.steps)
  const category = CATEGORIES.includes(input.category) ? input.category : "IT"

  // A live flow must stay valid; otherwise the AI agent could run a broken flow.
  if (flow.status === "LIVE") {
    const problems = validateFlow({ name, triggers, steps })
    if (problems.length) return { error: `Can't save a live flow with problems: ${problems[0]}` }
  }

  await prisma.actionFlow.update({
    where: { id: flow.id },
    data: { name, description: input.description?.trim().slice(0, 300) ?? "", category, triggers, steps },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function setFlowStatus(id: string, live: boolean): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  const flow = await findFlow(id, agent.workspaceId)
  if (!flow) return { error: "Flow not found." }

  if (live) {
    const problems = validateFlow({ name: flow.name, triggers: flow.triggers, steps: parseSteps(flow.steps) })
    if (problems.length) return { error: problems[0]! }
  }

  await prisma.actionFlow.update({ where: { id: flow.id }, data: { status: live ? "LIVE" : "DRAFT" } })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function deleteFlow(id: string) {
  const agent = await requireAgent()
  const flow = await findFlow(id, agent.workspaceId)
  if (flow) await prisma.actionFlow.delete({ where: { id: flow.id } })
  revalidatePath("/agent", "layout")
  redirect("/agent/flows")
}
