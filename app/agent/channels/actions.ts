"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { IntegrationType } from "@/lib/generated/prisma/enums"

const TYPES: IntegrationType[] = ["SLACK", "TEAMS"]

export async function connectChannel(input: {
  type: IntegrationType
  externalName: string
  defaultChannel: string
  aiAgentEnabled: boolean
}): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN") return { error: "Only admins can connect channels." }
  if (!TYPES.includes(input.type)) return { error: "Unknown channel." }
  const externalName = input.externalName?.trim().slice(0, 80)
  let defaultChannel = input.defaultChannel?.trim().slice(0, 80)
  if (!externalName) return { error: "Name the workspace or tenant you're connecting." }
  if (!defaultChannel) return { error: "Choose where employees will ask for help." }
  if (input.type === "SLACK" && !defaultChannel.startsWith("#")) defaultChannel = `#${defaultChannel}`

  await prisma.integration.upsert({
    where: { workspaceId_type: { workspaceId: agent.workspaceId, type: input.type } },
    update: { externalName, defaultChannel, aiAgentEnabled: Boolean(input.aiAgentEnabled) },
    create: {
      workspaceId: agent.workspaceId,
      type: input.type,
      externalName,
      defaultChannel,
      aiAgentEnabled: Boolean(input.aiAgentEnabled),
    },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function disconnectChannel(type: IntegrationType): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  if (agent.role !== "ADMIN") return { error: "Only admins can disconnect channels." }
  await prisma.integration.deleteMany({ where: { workspaceId: agent.workspaceId, type } })
  revalidatePath("/agent", "layout")
  return { ok: true }
}
