"use server"

import { revalidatePath } from "next/cache"

import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"

type Result = { error: string } | { ok: true; count?: number }

function parseTags(raw: string) {
  return [
    ...new Set(
      raw
        .split(",")
        .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-"))
        .filter(Boolean)
    ),
  ].slice(0, 10)
}

export async function createOrganization(input: {
  name: string
  domain?: string
  tags?: string
  notes?: string
}): Promise<Result> {
  const agent = await requireAgent()
  const name = input.name?.trim().slice(0, 100)
  if (!name) return { error: "Add an organization name." }

  const existing = await prisma.organization.findUnique({
    where: { workspaceId_name: { workspaceId: agent.workspaceId, name } },
  })
  if (existing)
    return { error: "An organization with that name already exists." }

  await prisma.organization.create({
    data: {
      workspaceId: agent.workspaceId,
      name,
      domain: input.domain?.trim().toLowerCase().slice(0, 120) || null,
      tags: parseTags(input.tags ?? ""),
      notes: input.notes?.trim().slice(0, 500) || null,
    },
  })

  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function updateOrganization(
  id: string,
  input: { name: string; domain?: string; tags?: string; notes?: string }
): Promise<Result> {
  const agent = await requireAgent()
  const org = await prisma.organization.findFirst({
    where: { id, workspaceId: agent.workspaceId },
  })
  if (!org) return { error: "Organization not found." }

  const name = input.name?.trim().slice(0, 100)
  if (!name) return { error: "Organization name is required." }

  try {
    await prisma.organization.update({
      where: { id: org.id },
      data: {
        name,
        domain: input.domain?.trim().toLowerCase().slice(0, 120) || null,
        tags: parseTags(input.tags ?? ""),
        notes: input.notes?.trim().slice(0, 500) || null,
      },
    })
  } catch {
    return { error: "Another organization already uses that name." }
  }

  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function deleteOrganization(id: string): Promise<Result> {
  const agent = await requireAgent()
  const result = await prisma.organization.deleteMany({
    where: { id, workspaceId: agent.workspaceId },
  })
  if (result.count === 0) return { error: "Organization not found." }
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function bulkImportOrganizations(
  rawText: string
): Promise<Result> {
  const agent = await requireAgent()
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 100)

  if (!lines.length) {
    return { error: "Paste at least one line (Organization Name, domain.com)." }
  }

  let imported = 0
  for (const line of lines) {
    const parts = line.split(",").map((p) => p.trim())
    const name = parts[0]?.slice(0, 100)
    const domain = parts[1]?.toLowerCase().slice(0, 120) || null
    if (!name) continue
    if (name.toLowerCase() === "name") continue

    await prisma.organization.upsert({
      where: { workspaceId_name: { workspaceId: agent.workspaceId, name } },
      update: { domain },
      create: {
        workspaceId: agent.workspaceId,
        name,
        domain,
        tags: [],
      },
    })
    imported++
  }

  if (imported === 0) {
    return { error: "No valid lines found. Use format: Acme Corp, acme.com" }
  }

  revalidatePath("/agent", "layout")
  return { ok: true, count: imported }
}
