"use client"

import { useState, useTransition } from "react"
import { XIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CATEGORY_LABEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
} from "@/lib/constants"
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
} from "@/lib/generated/prisma/enums"
import { updateTicket } from "../actions"

const UNASSIGNED = "__unassigned__"

type Props = {
  ticket: {
    id: string
    status: TicketStatus
    priority: TicketPriority
    type: TicketType
    category: TicketCategory
    assigneeId: string | null
    tags: string[]
  }
  agents: { id: string; name: string }[]
  currentAgentId: string
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  )
}

function EnumSelect<T extends string>({
  value,
  labels,
  onChange,
  disabled,
}: {
  value: T
  labels: Record<T, string>
  onChange: (v: T) => void
  disabled?: boolean
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as T)}
      disabled={disabled}
    >
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(labels) as T[]).map((k) => (
          <SelectItem key={k} value={k}>
            {labels[k]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function TicketProperties({ ticket, agents, currentAgentId }: Props) {
  const [pending, startTransition] = useTransition()
  const [tagDraft, setTagDraft] = useState("")

  function save(
    patch: Parameters<typeof updateTicket>[1],
    message = "Ticket updated"
  ) {
    startTransition(async () => {
      const result = await updateTicket(ticket.id, patch)
      if ("error" in result) toast.error(result.error)
      else toast.success(message)
    })
  }

  function addTag() {
    const tag = tagDraft.trim()
    if (!tag) return
    setTagDraft("")
    save({ tags: [...ticket.tags, tag] }, "Tag added")
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Properties
      </h2>

      <Field label="Assignee">
        <Select
          value={ticket.assigneeId ?? UNASSIGNED}
          onValueChange={(v) =>
            save({ assigneeId: v === UNASSIGNED ? null : v })
          }
          disabled={pending}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
            {agents.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
                {a.id === currentAgentId ? " (you)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {ticket.assigneeId !== currentAgentId && (
          <Button
            variant="link"
            size="xs"
            className="h-auto justify-start px-0"
            onClick={() =>
              save({ assigneeId: currentAgentId }, "Assigned to you")
            }
            disabled={pending}
          >
            Take it
          </Button>
        )}
      </Field>

      <Field label="Status">
        <EnumSelect
          value={ticket.status}
          labels={STATUS_LABEL}
          onChange={(status) => save({ status })}
          disabled={pending}
        />
      </Field>
      <Field label="Priority">
        <EnumSelect
          value={ticket.priority}
          labels={PRIORITY_LABEL}
          onChange={(priority) => save({ priority })}
          disabled={pending}
        />
      </Field>
      <Field label="Type">
        <EnumSelect
          value={ticket.type}
          labels={TYPE_LABEL}
          onChange={(type) => save({ type })}
          disabled={pending}
        />
      </Field>
      <Field label="Category">
        <EnumSelect
          value={ticket.category}
          labels={CATEGORY_LABEL}
          onChange={(category) => save({ category })}
          disabled={pending}
        />
      </Field>

      <Field label="Tags">
        <div className="flex flex-wrap gap-1.5">
          {ticket.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                className="text-muted-foreground hover:text-foreground"
                onClick={() =>
                  save(
                    { tags: ticket.tags.filter((t) => t !== tag) },
                    "Tag removed"
                  )
                }
                disabled={pending}
              >
                <XIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addTag()
          }}
        >
          <Input
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            placeholder="Add a tag and press Enter"
            className="h-8"
            maxLength={30}
            disabled={pending}
          />
        </form>
      </Field>
    </div>
  )
}
