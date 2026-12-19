"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { CATEGORY_LABEL, PRIORITY_LABEL, TYPE_LABEL } from "@/lib/constants"
import type {
  TicketCategory,
  TicketPriority,
  TicketType,
} from "@/lib/generated/prisma/enums"
import { createTicket } from "./actions"

export function NewTicketDialog({
  requesters,
  defaultOpen = false,
  defaultRequesterId = "",
  trigger,
}: {
  requesters: { id: string; name: string; email: string }[]
  defaultOpen?: boolean
  defaultRequesterId?: string
  trigger?: React.ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(defaultOpen)
  const [pending, startTransition] = useTransition()
  const [requesterId, setRequesterId] = useState(defaultRequesterId)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [priority, setPriority] = useState<TicketPriority>("NORMAL")
  const [type, setType] = useState<TicketType>("QUESTION")
  const [category, setCategory] = useState<TicketCategory>("IT")
  const [assignToMe, setAssignToMe] = useState(true)

  function reset() {
    setRequesterId(defaultRequesterId)
    setSubject("")
    setBody("")
    setPriority("NORMAL")
    setType("QUESTION")
    setCategory("IT")
    setAssignToMe(true)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await createTicket({
        subject,
        body,
        requesterId,
        priority,
        type,
        category,
        assignToMe,
      })
      if ("error" in result) {
        toast.error(result.error)
        return
      }
      toast.success(`Ticket #${result.number} created`)
      setOpen(false)
      reset()
      router.push(`/agent/tickets/${result.number}`)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <PlusIcon /> New ticket
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>New ticket</DialogTitle>
            <DialogDescription>
              Log a request on behalf of an employee.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Requester</Label>
            <Select value={requesterId} onValueChange={setRequesterId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose an employee" />
              </SelectTrigger>
              <SelectContent>
                {requesters.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}{" "}
                    <span className="text-muted-foreground">· {r.email}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="t-subject">Subject</Label>
            <Input
              id="t-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="t-body">Description</Label>
            <Textarea
              id="t-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as TicketType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as TicketPriority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as TicketCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={assignToMe}
              onCheckedChange={(c) => setAssignToMe(c === true)}
            />
            Assign to me
          </label>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                pending || !requesterId || !subject.trim() || !body.trim()
              }
            >
              {pending ? "Creating…" : "Create ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
