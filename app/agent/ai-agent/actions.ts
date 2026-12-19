"use server"

import { revalidatePath } from "next/cache"

import { respond, type EngineResult, type FlowState } from "@/lib/ai-engine"
import { parseSteps } from "@/lib/flows"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { AiTone } from "@/lib/generated/prisma/enums"

const TONES: AiTone[] = ["FRIENDLY", "PROFESSIONAL", "CONCISE"]

export async function updateAiAgent(input: {
  name: string
  tone: AiTone
  greeting: string
  escalationMessage: string
  enabled: boolean
  useKnowledge: boolean
  useFlows: boolean
}): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  const name = input.name?.trim().slice(0, 30)
  const greeting = input.greeting?.trim().slice(0, 500)
  const escalationMessage = input.escalationMessage?.trim().slice(0, 500)
  if (!name) return { error: "Give your AI agent a name." }
  if (!greeting) return { error: "Add a greeting." }
  if (!escalationMessage) return { error: "Add a hand-off message." }
  if (!TONES.includes(input.tone)) return { error: "Choose a tone." }

  await prisma.aiAgent.update({
    where: { workspaceId: agent.workspaceId },
    data: {
      name,
      tone: input.tone,
      greeting,
      escalationMessage,
      enabled: Boolean(input.enabled),
      useKnowledge: Boolean(input.useKnowledge),
      useFlows: Boolean(input.useFlows),
    },
  })
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function testAiAgent(
  message: string,
  state: FlowState | null,
  includeDrafts: boolean,
): Promise<EngineResult | { error: string }> {
  const agent = await requireAgent()
  const text = message?.trim().slice(0, 1000)
  if (!text) return { error: "Type a message to test." }

  const [aiAgent, articles, flows] = await Promise.all([
    prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
    prisma.knowledgeArticle.findMany({
      where: { workspaceId: agent.workspaceId, published: true },
      select: { id: true, title: true, body: true },
    }),
    prisma.actionFlow.findMany({
      where: { workspaceId: agent.workspaceId, ...(includeDrafts ? {} : { status: "LIVE" }) },
      select: { id: true, name: true, triggers: true, steps: true },
    }),
  ])
  if (!aiAgent) return { error: "AI agent not found." }

  const result = respond(text, state, aiAgent, {
    articles,
    flows: flows.map((f) => ({ ...f, steps: parseSteps(f.steps) })),
  })

  if (!agent.workspace.aiTestedAt) {
    await prisma.workspace.update({ where: { id: agent.workspaceId }, data: { aiTestedAt: new Date() } })
    revalidatePath("/agent", "layout")
  }
  return result
}

export async function escalateTestConversation(
  transcript: { from: "employee" | "ai"; text: string }[],
): Promise<{ error: string } | { ok: true; number: number }> {
  const agent = await requireAgent()
  const lines = transcript.filter((t) => t.text?.trim()).slice(-30)
  const firstQuestion = lines.find((l) => l.from === "employee")?.text.trim()
  if (!firstQuestion) return { error: "Nothing to hand off yet." }

  const requester = await prisma.requester.upsert({
    where: { workspaceId_email: { workspaceId: agent.workspaceId, email: agent.email } },
    update: {},
    create: {
      workspaceId: agent.workspaceId,
      name: agent.name,
      email: agent.email,
      department: "Service team",
      title: "Workspace admin (testing)",
      location: "—",
    },
  })

  const ws = await prisma.workspace.update({
    where: { id: agent.workspaceId },
    data: { nextTicketNumber: { increment: 1 } },
    select: { nextTicketNumber: true },
  })
  const number = ws.nextTicketNumber - 1

  await prisma.ticket.create({
    data: {
      workspaceId: agent.workspaceId,
      number,
      subject: firstQuestion.slice(0, 120),
      status: "NEW",
      channel: "AI_AGENT",
      tags: ["ai-handoff", "test"],
      requesterId: requester.id,
      messages: {
        create: lines.map((l, i) => ({
          authorType: l.from === "employee" ? ("REQUESTER" as const) : ("AI" as const),
          requesterId: l.from === "employee" ? requester.id : null,
          body: l.text.slice(0, 5000),
          createdAt: new Date(Date.now() - (lines.length - i) * 1000),
        })),
      },
    },
  })
  await prisma.aiAgent.update({
    where: { workspaceId: agent.workspaceId },
    data: { conversations: { increment: 1 } },
  })

  revalidatePath("/agent", "layout")
  return { ok: true, number }
}
