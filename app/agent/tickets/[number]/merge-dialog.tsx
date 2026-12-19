"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { MergeIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mergeTicket } from "../actions"

export function MergeDialog({
  ticketId,
  ticketNumber,
  suggestions,
}: {
  ticketId: string
  ticketNumber: number
  suggestions: { number: number; subject: string }[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState("")
  const [pending, start] = useTransition()
  const targetNumber = Number.parseInt(target, 10)
  const valid = Number.isFinite(targetNumber) && targetNumber !== ticketNumber

  function merge() {
    start(async () => {
      const res = await mergeTicket(ticketId, targetNumber)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success(`Merged #${ticketNumber} into #${targetNumber}`)
      setOpen(false)
      router.push(`/agent/tickets/${targetNumber}`)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <MergeIcon /> Merge
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) merge()
          }}
        >
          <DialogHeader>
            <DialogTitle>Merge #{ticketNumber} into another ticket</DialogTitle>
            <DialogDescription>
              Its conversation moves to the other ticket and #{ticketNumber}{" "}
              closes. Use this when the same person asked twice.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="merge-target">Ticket number</Label>
            <Input
              id="merge-target"
              inputMode="numeric"
              placeholder="e.g. 12"
              value={target}
              onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
          </div>
          {suggestions.length ? (
            <div className="grid gap-1.5">
              <span className="text-xs text-muted-foreground">
                Same requester
              </span>
              {suggestions.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setTarget(String(s.number))}
                  className="flex items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-muted data-[on=true]:border-foreground/60"
                  data-on={target === String(s.number)}
                >
                  <span className="text-xs text-muted-foreground">
                    #{s.number}
                  </span>
                  <span className="truncate">{s.subject}</span>
                </button>
              ))}
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || pending}>
              {pending
                ? "Merging…"
                : valid
                  ? `Merge into #${targetNumber}`
                  : "Merge"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
