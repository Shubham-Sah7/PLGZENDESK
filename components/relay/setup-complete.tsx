"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CheckCircle2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const KEY = "relay:setup-celebrated"

/** Shown once, the moment the last setup step is finished. */
export function SetupComplete({
  percent,
  onTrial,
}: {
  percent: number
  onTrial: boolean
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (percent < 100) return
    if (window.localStorage.getItem(KEY)) return
    window.localStorage.setItem(KEY, new Date().toISOString())
    const t = window.setTimeout(() => setOpen(true), 400)
    return () => window.clearTimeout(t)
  }, [percent])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-2 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
            <CheckCircle2Icon className="size-5" />
          </span>
          <DialogTitle>Your service desk is ready</DialogTitle>
          <DialogDescription>
            Employees can now get answers from your AI agent, run Action Flows
            and reach your team in the tools they already use. Try it yourself
            as an employee, or{" "}
            {onTrial
              ? "pick a plan to keep everything after the trial."
              : "keep building."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" asChild onClick={() => setOpen(false)}>
            <Link href="/agent/employee-view">Try the employee view</Link>
          </Button>
          {onTrial ? (
            <Button asChild onClick={() => setOpen(false)}>
              <Link href="/agent/settings#plan">Choose a plan</Link>
            </Button>
          ) : (
            <Button onClick={() => setOpen(false)}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
