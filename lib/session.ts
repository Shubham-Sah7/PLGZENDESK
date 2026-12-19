import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"

/**
 * Returns the signed-in agent (with their workspace), or null when the user
 * has not finished onboarding yet. Cached per request.
 */
export const getCurrentAgent = cache(async () => {
  const { userId } = await auth()
  if (!userId) return null

  return prisma.agent.findUnique({
    where: { clerkUserId: userId },
    include: { workspace: true },
  })
})

/** Use in pages and server actions that need a workspace. */
export async function requireAgent() {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const agent = await getCurrentAgent()
  if (!agent) redirect("/onboarding")

  return agent
}
