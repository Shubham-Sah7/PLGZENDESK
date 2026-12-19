import type { Metadata } from "next"
import { SignUp } from "@clerk/nextjs"

import { AuthShell } from "@/components/relay/auth-shell"

export const metadata: Metadata = { title: "Start your free trial" }

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ switch?: string }>
}) {
  const { switch: switchAccount } = await searchParams
  const isSwitch = switchAccount === "1"

  return (
    <AuthShell title="Give every employee an answer in seconds.">
      <SignUp oidcPrompt={isSwitch ? "select_account" : undefined} />
    </AuthShell>
  )
}
