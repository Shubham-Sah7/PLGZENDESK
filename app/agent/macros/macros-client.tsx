"use client"

import { useState, useTransition } from "react"
import { PencilIcon, PlusIcon, ReplyIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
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
import { STATUS_LABEL } from "@/lib/constants"
import type { TicketStatus } from "@/lib/generated/prisma/enums"
import { MACRO_PLACEHOLDERS } from "@/lib/macros"
import { addStarterMacros, deleteMacro, saveMacro } from "./actions"

type MacroRow = {
  id: string
  title: string
  body: string
  setStatus: TicketStatus | null
  addTags: string[]
  uses: number
}

const STATUS_CHOICES: TicketStatus[] = ["OPEN", "PENDING", "ON_HOLD", "SOLVED"]

export function MacrosClient({ macros }: { macros: MacroRow[] }) {
  const [editing, setEditing] = useState<MacroRow | "new" | null>(null)
  const [pending, start] = useTransition()

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {macros.length} {macros.length === 1 ? "macro" : "macros"}
        </p>
        <Button onClick={() => setEditing("new")}>
          <PlusIcon /> New macro
        </Button>
      </div>

      {macros.length ? (
        <ul className="divide-y rounded-md border bg-card">
          {macros.map((m) => (
            <li key={m.id} className="flex items-start gap-4 p-4">
              <ReplyIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{m.title}</span>
                  {m.setStatus ? (
                    <Badge variant="outline">
                      Sets {STATUS_LABEL[m.setStatus].toLowerCase()}
                    </Badge>
                  ) : null}
                  {m.addTags.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
                <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-muted-foreground">
                  {m.body}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Used {m.uses} {m.uses === 1 ? "time" : "times"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${m.title}`}
                  onClick={() => setEditing(m)}
                >
                  <PencilIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${m.title}`}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await deleteMacro(m.id)
                      toast.success(`Deleted “${m.title}”`)
                    })
                  }
                >
                  <Trash2Icon />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty className="rounded-md border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReplyIcon />
            </EmptyMedia>
            <EmptyTitle>No macros yet</EmptyTitle>
            <EmptyDescription>
              Start with four common replies, like asking for more details or
              confirming access, then edit them to sound like your team.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row justify-center gap-2">
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await addStarterMacros()
                  toast.success("Starter macros added")
                })
              }
            >
              Add starter macros
            </Button>
            <Button variant="outline" onClick={() => setEditing("new")}>
              Write your own
            </Button>
          </EmptyContent>
        </Empty>
      )}

      {editing ? (
        <MacroDialog
          key={editing === "new" ? "new" : editing.id}
          macro={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  )
}

function MacroDialog({
  macro,
  onClose,
}: {
  macro: MacroRow | null
  onClose: () => void
}) {
  const [title, setTitle] = useState(macro?.title ?? "")
  const [body, setBody] = useState(macro?.body ?? "")
  const [status, setStatus] = useState<string>(macro?.setStatus ?? "none")
  const [tags, setTags] = useState((macro?.addTags ?? []).join(", "))
  const [pending, start] = useTransition()

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            start(async () => {
              const res = await saveMacro(macro?.id ?? null, {
                title,
                body,
                setStatus: status === "none" ? null : (status as TicketStatus),
                addTags: tags.split(","),
              })
              if ("error" in res) toast.error(res.error)
              else {
                toast.success(macro ? "Macro saved" : "Macro created")
                onClose()
              }
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>{macro ? "Edit macro" : "New macro"}</DialogTitle>
            <DialogDescription>
              Placeholders are filled in when an agent applies the macro.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="macro-title">Name</Label>
            <Input
              id="macro-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Ask for a screenshot"
              maxLength={80}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="macro-body">Reply</Label>
            <Textarea
              id="macro-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              maxLength={5000}
            />
            <div className="flex flex-wrap gap-1">
              {MACRO_PLACEHOLDERS.map((p) => (
                <button
                  key={p.token}
                  type="button"
                  title={p.label}
                  onClick={() => setBody((b) => `${b}${p.token}`)}
                  className="rounded-sm border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {p.token}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Set status to</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Don&apos;t change</SelectItem>
                  {STATUS_CHOICES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="macro-tags">Add tags</Label>
              <Input
                id="macro-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="access, vpn"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save macro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
