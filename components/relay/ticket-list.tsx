import Link from "next/link"

import { SlaBadge } from "@/components/relay/sla-badge"
import { StatusBadge } from "@/components/relay/status-badge"
import { PRIORITY_LABEL } from "@/lib/constants"
import { timeAgo } from "@/lib/format"
import type { TicketPriority, TicketStatus } from "@/lib/generated/prisma/enums"
import type { SlaState } from "@/lib/sla"

export type CompactTicket = {
  id: string
  number: number
  subject: string
  status: TicketStatus
  priority: TicketPriority
  updatedAt: Date
  requesterName?: string
  sla: SlaState | null
}

/** A simple ticket list for detail pages. */
export function CompactTicketList({
  tickets,
  empty,
}: {
  tickets: CompactTicket[]
  empty: string
}) {
  if (!tickets.length)
    return <p className="p-4 text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="divide-y">
      {tickets.map((t) => (
        <li key={t.id}>
          <Link
            href={`/agent/tickets/${t.number}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/40"
          >
            <StatusBadge status={t.status} />
            <span className="text-xs text-muted-foreground tabular-nums">
              #{t.number}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {t.subject}
            </span>
            {t.requesterName ? (
              <span className="text-xs text-muted-foreground">
                {t.requesterName}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">
              {PRIORITY_LABEL[t.priority]}
            </span>
            <SlaBadge sla={t.sla} />
            <span className="w-20 text-right text-xs text-muted-foreground">
              {timeAgo(t.updatedAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
