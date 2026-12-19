import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { currentUser } from "@clerk/nextjs/server"

import { getCurrentAgent } from "@/lib/session"
import { OnboardingWizard } from "./onboarding-wizard"

export const metadata: Metadata = { title: "Set up your workspace" }

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>
}) {
  const agent = await getCurrentAgent()
  // ?preview=1 lets an onboarded admin revisit the wizard (screen switcher / demos).
  // Submitting it never creates a second workspace: the action redirects existing agents.
  if (agent && (await searchParams).preview !== "1") redirect("/agent/home")

  const user = await currentUser()
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses[0]?.emailAddress ??
    null
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    null
  return (
    <OnboardingWizard
      firstName={user?.firstName ?? null}
      accountName={name}
      accountEmail={email}
    />
  )
}
