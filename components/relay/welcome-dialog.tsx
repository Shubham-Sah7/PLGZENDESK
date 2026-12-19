"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  CheckCircle2Icon,
  InboxIcon,
  MessageSquareTextIcon,
  WorkflowIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function WelcomeDialog({
  workspaceName,
  aiName,
}: {
  workspaceName: string
  aiName: string
}) {
  const [open, setOpen] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  function close(next?: string) {
    setOpen(false)
    router.replace(next ?? pathname, { scroll: false })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2Icon className="size-5" />
          </span>
          <DialogTitle className="text-xl">
            {workspaceName} is ready
          </DialogTitle>
          <DialogDescription>
            We added sample tickets, starter articles and draft Action Flows so
            you can explore right away.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-3 text-sm">
          <li className="flex gap-3">
            <MessageSquareTextIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <b>{aiName}</b>, your AI agent, is trained on your starter
              knowledge.
            </span>
          </li>
          <li className="flex gap-3">
            <WorkflowIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              Draft Action Flows are waiting for you to review and publish.
            </span>
          </li>
          <li className="flex gap-3">
            <InboxIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>Sample tickets show how hand-offs arrive in your queue.</span>
          </li>
        </ul>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={() => close()}>
            Explore on my own
          </Button>
          <Button onClick={() => close("/agent/ai-agent")}>
            Test {aiName} now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
