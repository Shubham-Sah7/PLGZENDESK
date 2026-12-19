import Link from "next/link"
import { MessageSquareTextIcon } from "lucide-react"

import { PersonAvatar } from "@/components/relay/person-avatar"
import { StatusBadge } from "@/components/relay/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CHANNEL_LABEL, PRIORITY_LABEL, PRIORITY_STYLE } from "@/lib/constants"
import { shortDate } from "@/lib/format"
import type {
  Channel,
  TicketPriority,
  TicketStatus,
} from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"

export type TicketRow = {
  id: string
  number: number
  subject: string
  status: TicketStatus
  priority: TicketPriority
  channel: Channel
  aiResolved: boolean
  updatedAt: Date
  requester: { name: string }
  assignee: { name: string } | null
}

export function TicketTable({
  tickets,
  compact = false,
}: {
  tickets: TicketRow[]
  compact?: boolean
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-24">Status</TableHead>
          <TableHead>Subject</TableHead>
          <TableHead className="hidden md:table-cell">Requester</TableHead>
          {!compact && (
            <TableHead className="hidden lg:table-cell">Channel</TableHead>
          )}
          <TableHead className="hidden sm:table-cell">Priority</TableHead>
          {!compact && (
            <TableHead className="hidden lg:table-cell">Assignee</TableHead>
          )}
          <TableHead className="w-24 text-right">Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tickets.map((t) => (
          <TableRow key={t.id} className="relative cursor-pointer">
            <TableCell>
              <StatusBadge status={t.status} />
            </TableCell>
            <TableCell className="w-full max-w-0">
              <Link
                href={`/agent/tickets/${t.number}`}
                className="block truncate font-medium after:absolute after:inset-0 hover:underline"
              >
                {t.subject}
              </Link>
              <span className="text-xs text-muted-foreground">#{t.number}</span>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              <div className="flex items-center gap-2">
                <PersonAvatar
                  name={t.requester.name}
                  className="size-6 text-[10px]"
                />
                <span className="truncate">{t.requester.name}</span>
              </div>
            </TableCell>
            {!compact && (
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                <span className="inline-flex items-center gap-1">
                  {t.channel === "AI_AGENT" && (
                    <MessageSquareTextIcon className="size-3.5 text-primary" />
                  )}
                  {CHANNEL_LABEL[t.channel]}
                </span>
              </TableCell>
            )}
            <TableCell
              className={cn("hidden sm:table-cell", PRIORITY_STYLE[t.priority])}
            >
              {PRIORITY_LABEL[t.priority]}
            </TableCell>
            {!compact && (
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {t.assignee?.name ?? (t.aiResolved ? "AI agent" : "—")}
              </TableCell>
            )}
            <TableCell className="text-right text-muted-foreground">
              {shortDate(t.updatedAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
