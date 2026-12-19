"use server"

import { redirect } from "next/navigation"
import { addDays } from "date-fns"
import { auth, currentUser } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"
import { seedWorkspace } from "@/lib/seed-workspace"
import { slugify } from "@/lib/format"
import { TRIAL_DAYS } from "@/lib/constants"
import type { AiTone, UseCase } from "@/lib/generated/prisma/enums"

const TEAM_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"]
const USE_CASES: UseCase[] = ["IT", "HR", "BOTH"]
const TONES: AiTone[] = ["FRIENDLY", "PROFESSIONAL", "CONCISE"]
const CHANNELS = ["SLACK", "TEAMS", "EMAIL", "WEB"]

export type OnboardingInput = {
  workspaceName: string
  teamSize: string
  useCase: UseCase
  channels: string[]
  aiName: string
  tone: AiTone
}

export async function createWorkspace(input: OnboardingInput): Promise<{ error: string } | void> {
  const { userId } = await auth()
  if (!userId) return { error: "Your session expired. Please sign in again." }

  const existing = await prisma.agent.findUnique({ where: { clerkUserId: userId } })
  if (existing) redirect("/agent/home")

  const workspaceName = input.workspaceName?.trim().slice(0, 60)
  const aiName = input.aiName?.trim().slice(0, 30)
  if (!workspaceName) return { error: "Add your company or team name." }
  if (!aiName) return { error: "Give your AI agent a name." }
  if (!TEAM_SIZES.includes(input.teamSize)) return { error: "Choose your team size." }
  if (!USE_CASES.includes(input.useCase)) return { error: "Choose what your team supports." }
  if (!TONES.includes(input.tone)) return { error: "Choose a tone for your AI agent." }
  const channels = (input.channels ?? []).filter((c) => CHANNELS.includes(c))

  const user = await currentUser()
  const email =
    user?.primaryEmailAddress?.emailAddress ?? user?.emailAddresses[0]?.emailAddress ?? `${userId}@users.relay.app`
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || email.split("@")[0]!

  const base = slugify(workspaceName) || "workspace"
  let subdomain = base
  for (let i = 0; await prisma.workspace.findUnique({ where: { subdomain } }); i++) {
    subdomain = `${base}-${Math.random().toString(36).slice(2, 6)}`
    if (i > 5) return { error: "Couldn't reserve a workspace address. Please try again." }
  }

  try {
    await seedWorkspace({
      workspaceName,
      subdomain,
      useCase: input.useCase,
      teamSize: input.teamSize,
      preferredChannels: channels,
      trialEndsAt: addDays(new Date(), TRIAL_DAYS),
      owner: { clerkUserId: userId, name, email },
      aiAgent: { name: aiName, tone: input.tone },
    })
  } catch (error) {
    console.error("Failed to create workspace", error)
    return { error: "Something went wrong while setting up your workspace. Please try again." }
  }

  redirect("/agent/home?welcome=1")
}
