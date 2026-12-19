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

export async function createCustomer(input: {
  name: string
  email: string
  department?: string
  title?: string
  location?: string
  timezone?: string
  tags?: string
  organizationId?: string | null
}): Promise<Result> {
  const agent = await requireAgent()
  const name = input.name?.trim().slice(0, 100)
  const email = input.email?.trim().toLowerCase().slice(0, 150)
  if (!name) return { error: "Add a customer name." }
  if (!email || !email.includes("@"))
    return { error: "Enter a valid email address." }

  const existing = await prisma.requester.findUnique({
    where: { workspaceId_email: { workspaceId: agent.workspaceId, email } },
  })
  if (existing) return { error: "A customer with that email already exists." }

  let organizationId: string | null = null
  if (input.organizationId) {
    const org = await prisma.organization.findFirst({
      where: { id: input.organizationId, workspaceId: agent.workspaceId },
      select: { id: true },
    })
    if (org) organizationId = org.id
  }

  await prisma.requester.create({
    data: {
      workspaceId: agent.workspaceId,
      organizationId,
      name,
      email,
      department: input.department?.trim().slice(0, 80) || "General",
      title: input.title?.trim().slice(0, 80) || "Employee",
      location: input.location?.trim().slice(0, 80) || "Remote",
      timezone: input.timezone?.trim().slice(0, 80) || "(GMT+05:30) Chennai",
      tags: parseTags(input.tags ?? ""),
    },
  })

  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function updateCustomer(
  id: string,
  input: {
    name: string
    email: string
    tags: string
    timezone: string
    organizationId: string | null
    suspended: boolean
  }
): Promise<Result> {
  const agent = await requireAgent()
  const customer = await prisma.requester.findFirst({
    where: { id, workspaceId: agent.workspaceId },
  })
  if (!customer) return { error: "Customer not found." }

  const name = input.name?.trim().slice(0, 100)
  const email = input.email?.trim().toLowerCase().slice(0, 150)
  if (!name) return { error: "Name is required." }
  if (!email || !email.includes("@"))
    return { error: "Enter a valid email address." }

  let organizationId: string | null = null
  if (input.organizationId) {
    const org = await prisma.organization.findFirst({
      where: { id: input.organizationId, workspaceId: agent.workspaceId },
      select: { id: true },
    })
    if (org) organizationId = org.id
  }

  try {
    await prisma.requester.update({
      where: { id: customer.id },
      data: {
        name,
        email,
        tags: parseTags(input.tags),
        timezone: input.timezone.trim().slice(0, 80) || "(GMT+05:30) Chennai",
        organizationId,
        suspended: input.suspended,
      },
    })
  } catch {
    return { error: "Another customer already uses that email." }
  }

  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function setCustomerSuspended(
  id: string,
  suspended: boolean
): Promise<Result> {
  const agent = await requireAgent()
  const result = await prisma.requester.updateMany({
    where: { id, workspaceId: agent.workspaceId },
    data: { suspended },
  })
  if (result.count === 0) return { error: "Customer not found." }
  revalidatePath("/agent", "layout")
  return { ok: true }
}

export async function bulkImportCustomers(rawText: string): Promise<Result> {
  const agent = await requireAgent()
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 100)

  if (!lines.length)
    return { error: "Paste at least one customer line (Name, email)." }

  let imported = 0
  for (const line of lines) {
    const parts = line.split(",").map((p) => p.trim())
    const name = parts[0]?.slice(0, 100)
    const email = parts[1]?.toLowerCase().slice(0, 150)
    if (!name || !email || !email.includes("@")) continue
    if (name.toLowerCase() === "name" && email.toLowerCase() === "email")
      continue

    await prisma.requester.upsert({
      where: { workspaceId_email: { workspaceId: agent.workspaceId, email } },
      update: { name },
      create: {
        workspaceId: agent.workspaceId,
        name,
        email,
        department: parts[2]?.slice(0, 80) || "General",
        title: "Customer",
        location: "Remote",
        timezone: "(GMT+05:30) Chennai",
        tags: [],
      },
    })
    imported++
  }

  if (imported === 0) {
    return {
      error: "No valid lines found. Use format: Name, email@company.com",
    }
  }

  revalidatePath("/agent", "layout")
  return { ok: true, count: imported }
}
