"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { AgentRole } from "@/lib/generated/prisma/enums"

const TRIAL_SEATS = 5
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function renameWorkspace(
  name: string
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN")
    return { error: "Only admins can rename the workspace." }
  const clean = name?.trim().slice(0, 60)
  if (!clean) return { error: "Workspace name can't be empty." }
  await prisma.workspace.update({
    where: { id: agent.workspaceId },
    data: { name: clean },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function inviteTeammate(input: {
  name: string
  email: string
  role: AgentRole
}): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN")
    return { error: "Only admins can invite teammates." }
  const name = input.name?.trim().slice(0, 80)
  const email = input.email?.trim().toLowerCase().slice(0, 120)
  if (!name) return { error: "Add their name." }
  if (!email || !EMAIL.test(email))
    return { error: "Enter a valid email address." }
  const role: AgentRole = input.role === "ADMIN" ? "ADMIN" : "AGENT"

  const count = await prisma.agent.count({
    where: { workspaceId: agent.workspaceId },
  })
  if (agent.workspace.plan === "TRIAL" && count >= TRIAL_SEATS)
    return {
      error: "Trials include up to 5 agents. Choose a plan to add more.",
    }

  const existing = await prisma.agent.findUnique({
    where: { workspaceId_email: { workspaceId: agent.workspaceId, email } },
  })
  if (existing) return { error: `${email} is already on your team.` }

  await prisma.agent.create({
    data: { workspaceId: agent.workspaceId, name, email, role },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function removeTeammate(
  id: string
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN")
    return { error: "Only admins can remove teammates." }
  if (id === agent.id) return { error: "You can't remove yourself." }
  const target = await prisma.agent.findFirst({
    where: { id, workspaceId: agent.workspaceId },
  })
  if (!target) return { error: "Teammate not found." }
  await prisma.agent.delete({ where: { id: target.id } })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function choosePlan(
  plan: "TEAM" | "ENTERPRISE" | "TRIAL"
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN")
    return { error: "Only admins can change the plan." }
  if (plan !== "TEAM" && plan !== "ENTERPRISE" && plan !== "TRIAL") {
    return { error: "Unknown plan." }
  }
  await prisma.workspace.update({
    where: { id: agent.workspaceId },
    data: { plan, planStartedAt: plan === "TRIAL" ? null : new Date() },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}
