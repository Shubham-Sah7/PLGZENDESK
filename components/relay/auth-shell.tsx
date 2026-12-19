import Link from "next/link"
import { CheckCircle2Icon } from "lucide-react"

import { Logo } from "@/components/relay/logo"

const POINTS = [
  "Free for 14 days. No credit card needed",
  "AI agent answers employees in Slack and Teams",
  "Automate requests with no-code Action Flows",
]

export function AuthShell({
  children,
  title,
}: {
  children: React.ReactNode
  title: string
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Link href="/" className="text-white">
          <Logo />
        </Link>
        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            {title}
          </h2>
          <ul className="space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-sidebar-primary" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sidebar-foreground/60">
          Trusted by service teams in fast-growing companies.
        </p>
      </div>
      <div className="flex flex-col items-center justify-center gap-6 p-6">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        {children}
      </div>
    </div>
  )
}
