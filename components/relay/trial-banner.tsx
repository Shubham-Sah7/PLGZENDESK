"use client"

import Link from "next/link"
import { RocketIcon } from "lucide-react"

import { daysLeft } from "@/lib/format"

export function TrialBanner({
  trialEndsAt,
  plan = "TRIAL",
  activation,
  onOpenLaunchpad,
}: {
  trialEndsAt: Date
  plan?: "TRIAL" | "TEAM" | "ENTERPRISE"
  activation: number
  onOpenLaunchpad?: () => void
}) {
  const days = daysLeft(trialEndsAt)

  return (
    <div className="flex h-11 items-center justify-between gap-3 bg-[#2f3941] px-3 text-xs text-white md:px-4">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenLaunchpad}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-white/20"
        >
          <RocketIcon className="size-3.5" />
          <span>Launchpad</span>
          {activation < 100 ? (
            <span className="text-white/60 tabular-nums">
              · {activation}%<span className="hidden sm:inline"> set up</span>
            </span>
          ) : null}
        </button>
      </div>

      {plan !== "TRIAL" ? (
        <Link
          href="/agent/settings#plan"
          className="text-white/80 transition-colors hover:text-white"
        >
          {plan === "TEAM" ? "Team plan" : "Enterprise plan"}
        </Link>
      ) : (
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden text-white/90 sm:inline">
            {days > 0
              ? `You have ${days} ${days === 1 ? "day" : "days"} left in your trial`
              : "Your free trial has ended"}
          </span>
          <Link
            href="/agent/settings#plan"
            className="hidden h-7 items-center rounded-md border border-white/40 px-3 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-white/10 sm:inline-flex"
          >
            Compare plans
          </Link>
          <Link
            href="/agent/settings#plan"
            className="inline-flex h-7 items-center rounded-md bg-white px-3.5 text-xs font-semibold whitespace-nowrap text-[#2f3941] transition-colors hover:bg-white/90"
          >
            <span className="sm:hidden">Upgrade</span>
            <span className="hidden sm:inline">Buy your trial</span>
          </Link>
        </div>
      )}
    </div>
  )
}
