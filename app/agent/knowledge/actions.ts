"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import type { TicketCategory } from "@/lib/generated/prisma/enums"

const CATEGORIES: TicketCategory[] = [
  "IT",
  "HR",
  "FACILITIES",
  "FINANCE",
  "OTHER",
]

type Input = {
  title: string
  body: string
  category: TicketCategory
  published: boolean
}

function validate(input: Input):
  | { error: string; data?: never }
  | {
      error?: never
      data: {
        title: string
        body: string
        category: TicketCategory
        published: boolean
      }
    } {
  const title = (input.title ?? "").trim().slice(0, 150)
  const body = (input.body ?? "").trim().slice(0, 20_000)
  if (!title) return { error: "Add a title." }
  if (!body || body.length < 20)
    return {
      error:
        "Write at least a sentence or two so the AI agent has something to answer with.",
    }
  const category = CATEGORIES.includes(input.category)
    ? input.category
    : "OTHER"
  return {
    data: { title, body, category, published: Boolean(input.published) },
  }
}

export async function saveArticle(
  id: string | null,
  input: Input
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  const v = validate(input)
  if (v.error !== undefined) return { error: v.error }

  if (id) {
    const existing = await prisma.knowledgeArticle.findFirst({
      where: { id, workspaceId: agent.workspaceId },
    })
    if (!existing) return { error: "Article not found." }
    await prisma.knowledgeArticle.update({ where: { id }, data: v.data })
  } else {
    await prisma.knowledgeArticle.create({
      data: { ...v.data, workspaceId: agent.workspaceId },
    })
  }
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function deleteArticle(
  id: string
): Promise<{ error: string } | { ok: true }> {
  const agent = await requireAgent()
  const result = await prisma.knowledgeArticle.deleteMany({
    where: { id, workspaceId: agent.workspaceId },
  })
  if (result.count === 0) return { error: "Article not found." }
  revalidatePath("/agent", "layout")
  return { ok: true }
}
