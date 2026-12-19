"use client"

import { useState, useTransition } from "react"
import { CheckIcon } from "lucide-react"
import { toast } from "sonner"

import { choosePlan } from "@/app/agent/settings/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type Plan = "TRIAL" | "TEAM" | "ENTERPRISE"

const PLANS: {
  id: Exclude<Plan, "TRIAL">
  name: string
  price: string
  unit?: string
  features: string[]
}[] = [
  {
    id: "TEAM",
    name: "Team",
    price: "$49",
    unit: "/agent/mo",
    features: [
      "Unlimited agents",
      "AI agent + Action Flows",
      "Slack & Teams",
      "Reporting",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    price: "Custom",
    features: [
      "Everything in Team",
      "SSO & SCIM",
      "Audit log",
      "Dedicated success manager",
    ],
  },
]

export function PlanPicker({
  current,
  agentCount,
  isAdmin,
}: {
  current: Plan
  agentCount: number
  isAdmin: boolean
}) {
  const [confirming, setConfirming] = useState<Exclude<Plan, "TRIAL"> | null>(
    null
  )
  const [pending, start] = useTransition()
  const selected = PLANS.find((p) => p.id === confirming)

  function apply(plan: Plan, message: string) {
    start(async () => {
      const res = await choosePlan(plan)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success(message)
      setConfirming(null)
    })
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.map((p) => {
          const active = current === p.id
          return (
            <div
              key={p.id}
              className={cn(
                "flex flex-col rounded-md border p-5",
                active && "border-foreground/70 ring-1 ring-foreground/70"
              )}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">{p.name}</span>
                <span className="text-lg font-semibold">
                  {p.price}
                  {p.unit ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      {p.unit}
                    </span>
                  ) : null}
                </span>
              </div>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <CheckIcon className="size-4 text-primary" /> {f}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-5"
                variant={active ? "outline" : "default"}
                disabled={active || !isAdmin || pending}
                onClick={() => setConfirming(p.id)}
              >
                {active
                  ? "Current plan"
                  : p.id === "ENTERPRISE"
                    ? "Choose Enterprise"
                    : "Choose Team"}
              </Button>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Billing is simulated in this prototype. No payment is taken, and your
          trial data is kept.
          {!isAdmin ? " Only admins can change the plan." : ""}
        </span>
        {current !== "TRIAL" && isAdmin ? (
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            disabled={pending}
            onClick={() => apply("TRIAL", "Switched back to the free trial")}
          >
            Switch back to trial
          </Button>
        ) : null}
      </div>

      <Dialog
        open={Boolean(confirming)}
        onOpenChange={(o) => !o && setConfirming(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Switch to {selected?.name}?</DialogTitle>
            <DialogDescription>
              {selected?.id === "TEAM"
                ? `${agentCount} ${agentCount === 1 ? "agent" : "agents"} × $49 = $${agentCount * 49}/month. `
                : "Enterprise pricing is agreed with sales. "}
              Everything you set up during the trial stays in place.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                selected &&
                apply(selected.id, `You're on the ${selected.name} plan`)
              }
            >
              {pending ? "Switching…" : `Confirm ${selected?.name}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
