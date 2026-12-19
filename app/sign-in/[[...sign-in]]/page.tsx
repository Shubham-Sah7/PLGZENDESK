import type { Metadata } from "next"
import Link from "next/link"
import { Show, SignIn } from "@clerk/nextjs"
import { ArrowLeftIcon } from "lucide-react"

import { AuthShell } from "@/components/relay/auth-shell"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Sign in" }

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ switch?: string }>
}) {
  const { switch: switchAccount } = await searchParams
  const isSwitch = switchAccount === "1"

  return (
    <AuthShell
      title={
        isSwitch
          ? "Switch to another Relay account."
          : "Welcome back to your service desk."
      }
    >
      <SignIn
        oidcPrompt={isSwitch ? "select_account" : undefined}
        fallbackRedirectUrl="/agent/home"
      />
      <Show when="signed-in">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/agent/home">
            <ArrowLeftIcon /> Back to current workspace
          </Link>
        </Button>
      </Show>
    </AuthShell>
  )
}
