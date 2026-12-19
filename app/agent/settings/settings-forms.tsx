"use client"

import { useState, useTransition } from "react"
import { UserPlusIcon, XIcon } from "lucide-react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AgentRole } from "@/lib/generated/prisma/enums"
import { inviteTeammate, removeTeammate, renameWorkspace } from "./actions"

export function WorkspaceNameForm({
  initial,
  disabled,
}: {
  initial: string
  disabled: boolean
}) {
  const [name, setName] = useState(initial)
  const [pending, startTransition] = useTransition()
  return (
    <form
      className="flex max-w-md items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        startTransition(async () => {
          const r = await renameWorkspace(name)
          if ("error" in r) toast.error(r.error)
          else toast.success("Workspace renamed")
        })
      }}
    >
      <div className="grid flex-1 gap-2">
        <Label htmlFor="ws-name">Name</Label>
        <Input
          id="ws-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          disabled={disabled}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={disabled || pending || name.trim() === initial}
      >
        Save
      </Button>
    </form>
  )
}

export function InviteDialog({ seatsFull = false }: { seatsFull?: boolean }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<AgentRole>("AGENT")
  const [pending, startTransition] = useTransition()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlusIcon /> Invite
        </Button>
      </DialogTrigger>
      <DialogContent>
        {seatsFull ? (
          <>
            <DialogHeader>
              <DialogTitle>All 5 trial seats are in use</DialogTitle>
              <DialogDescription>
                Trials include up to 5 agents. Choose the Team plan for
                unlimited agents at $49 per agent a month. Everything you set up
                stays in place.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Not now
              </Button>
              <Button asChild onClick={() => setOpen(false)}>
                <a href="#plan">Compare plans</a>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              startTransition(async () => {
                const r = await inviteTeammate({ name, email, role })
                if ("error" in r) toast.error(r.error)
                else {
                  toast.success(`${name} added to your team`)
                  setOpen(false)
                  setName("")
                  setEmail("")
                  setRole("AGENT")
                }
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Invite a teammate</DialogTitle>
              <DialogDescription>
                They&apos;ll be able to work tickets and see reports.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="inv-name">Name</Label>
              <Input
                id="inv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="inv-email">Work email</Label>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(v) => setRole(v as AgentRole)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AGENT">Agent: works tickets</SelectItem>
                  <SelectItem value="ADMIN">
                    Admin: also manages AI agent, flows and channels
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="submit"
                disabled={pending || !name.trim() || !email.trim()}
              >
                {pending ? "Adding…" : "Add teammate"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function RemoveTeammateButton({
  id,
  name,
}: {
  id: string
  name: string
}) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Remove ${name}`}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await removeTeammate(id)
          if ("error" in r) toast.error(r.error)
          else toast.success(`${name} removed`)
        })
      }
    >
      <XIcon />
    </Button>
  )
}
