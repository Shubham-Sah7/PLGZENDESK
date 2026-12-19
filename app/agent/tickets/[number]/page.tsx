import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareTextIcon,
  PaperclipIcon,
} from "lucide-react"

import { PersonAvatar } from "@/components/relay/person-avatar"
import { SlaBadge } from "@/components/relay/sla-badge"
import { StatusBadge } from "@/components/relay/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { suggestReply } from "@/lib/ai-engine"
import { formatBytes } from "@/lib/attachments"
import { CHANNEL_LABEL } from "@/lib/constants"
import { longDate, shortDate, timeAgo } from "@/lib/format"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { slaFor } from "@/lib/sla"
import { cn } from "@/lib/utils"
import { MergeDialog } from "./merge-dialog"
import { TicketComposer } from "./ticket-composer"
import { TicketProperties } from "./ticket-properties"

type Params = { params: Promise<{ number: string }> }

async function loadTicket(workspaceId: string, raw: string) {
  const number = Number.parseInt(raw, 10)
  if (!Number.isFinite(number)) return null
  return prisma.ticket.findUnique({
    where: { workspaceId_number: { workspaceId, number } },
    include: {
      requester: true,
      assignee: true,
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          agent: { select: { name: true } },
          requester: { select: { name: true } },
          attachments: {
            select: { id: true, filename: true, size: true, contentType: true },
          },
        },
      },
      mergedInto: { select: { number: true, subject: true } },
    },
  })
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { number } = await params
  return { title: `Ticket #${number}` }
}

export default async function TicketPage({ params }: Params) {
  const agent = await requireAgent()
  const { number } = await params
  const ticket = await loadTicket(agent.workspaceId, number)
  if (!ticket) notFound()

  const [agents, articles, aiAgent, otherTickets, macros] = await Promise.all([
    prisma.agent.findMany({
      where: { workspaceId: agent.workspaceId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.knowledgeArticle.findMany({
      where: { workspaceId: agent.workspaceId, published: true },
      select: { id: true, title: true, body: true },
    }),
    prisma.aiAgent.findUnique({ where: { workspaceId: agent.workspaceId } }),
    prisma.ticket.findMany({
      where: {
        workspaceId: agent.workspaceId,
        requesterId: ticket.requesterId,
        NOT: { id: ticket.id },
      },
      select: {
        id: true,
        number: true,
        subject: true,
        status: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.macro.findMany({
      where: { workspaceId: agent.workspaceId },
      orderBy: [{ uses: "desc" }, { title: "asc" }],
      select: { id: true, title: true, body: true, setStatus: true },
    }),
  ])
  const sla = slaFor(ticket, ticket.messages)

  const firstRequesterMessage =
    ticket.messages.find((m) => m.authorType === "REQUESTER")?.body ?? ""
  const solved = ticket.status === "SOLVED" || ticket.status === "CLOSED"
  const suggestion = solved
    ? null
    : suggestReply(`${ticket.subject} ${firstRequesterMessage}`, articles, {
        requesterFirstName: ticket.requester.name.split(" ")[0]!,
        agentFirstName: agent.name.split(" ")[0]!,
        tone: aiAgent?.tone ?? "FRIENDLY",
      })

  return (
    <div className="grid min-h-[calc(100svh-3rem)] lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_300px]">
      {/* Properties */}
      <aside className="order-2 border-t p-4 lg:order-none lg:border-t-0 lg:border-r">
        <TicketProperties
          ticket={{
            id: ticket.id,
            status: ticket.status,
            priority: ticket.priority,
            type: ticket.type,
            category: ticket.category,
            assigneeId: ticket.assigneeId,
            tags: ticket.tags,
          }}
          agents={agents}
          currentAgentId={agent.id}
        />
      </aside>

      {/* Conversation */}
      <section className="flex min-w-0 flex-col">
        <header className="border-b px-4 py-3 md:px-6">
          <Button
            variant="ghost"
            size="sm"
            className="mb-1 -ml-2 text-muted-foreground"
            asChild
          >
            <Link href="/agent/tickets">
              <ArrowLeftIcon /> Tickets
            </Link>
          </Button>
          <div className="flex flex-wrap items-start gap-2">
            <StatusBadge status={ticket.status} />
            <h1 className="min-w-0 flex-1 text-lg font-semibold">
              {ticket.subject}
            </h1>
            {!ticket.mergedIntoId ? (
              <MergeDialog
                ticketId={ticket.id}
                ticketNumber={ticket.number}
                suggestions={otherTickets
                  .filter((t) => t.status !== "CLOSED")
                  .map((t) => ({ number: t.number, subject: t.subject }))}
              />
            ) : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            #{ticket.number} · via {CHANNEL_LABEL[ticket.channel]} · opened{" "}
            {timeAgo(ticket.createdAt)}
            {sla ? <SlaBadge sla={sla} showKind className="ml-2" /> : null}
            {ticket.aiResolved && (
              <Badge variant="secondary" className="ml-2 gap-1">
                <MessageSquareTextIcon className="size-3" /> Resolved by AI
                agent
              </Badge>
            )}
          </p>
        </header>

        {ticket.mergedInto ? (
          <div className="mx-4 mt-4 flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm md:mx-6">
            <span className="flex-1">
              This ticket was merged into #{ticket.mergedInto.number} “
              {ticket.mergedInto.subject}”.
            </span>
            <Button size="sm" variant="outline" asChild>
              <Link href={`/agent/tickets/${ticket.mergedInto.number}`}>
                Open #{ticket.mergedInto.number}
              </Link>
            </Button>
          </div>
        ) : null}

        <ol className="flex-1 space-y-5 px-4 py-6 md:px-6">
          {ticket.messages.map((m) => {
            if (m.authorType === "SYSTEM") {
              return (
                <li
                  key={m.id}
                  className="flex items-center gap-3 text-xs text-muted-foreground"
                >
                  <span className="h-px flex-1 bg-border" />
                  {m.body} · {shortDate(m.createdAt)}
                  <span className="h-px flex-1 bg-border" />
                </li>
              )
            }
            const name =
              m.authorType === "AI"
                ? (aiAgent?.name ?? "AI agent")
                : m.authorType === "REQUESTER"
                  ? (m.requester?.name ?? ticket.requester.name)
                  : (m.agent?.name ?? "Agent")
            return (
              <li key={m.id} className="flex gap-3">
                <PersonAvatar name={name} bot={m.authorType === "AI"} />
                <div
                  className={cn(
                    "min-w-0 flex-1 rounded-md border px-4 py-3",
                    m.isInternal &&
                      "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10",
                    m.authorType === "AI" && "border-primary/20 bg-primary/5"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="font-semibold">{name}</span>
                    {m.authorType === "AI" && (
                      <Badge variant="secondary">AI agent</Badge>
                    )}
                    {m.isInternal && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                        <LockIcon className="size-3" /> Internal note
                      </span>
                    )}
                    <time
                      className="text-xs text-muted-foreground"
                      title={longDate(m.createdAt)}
                    >
                      {timeAgo(m.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">
                    {m.body}
                  </p>
                  {m.attachments.length ? (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.attachments.map((a) => (
                        <li key={a.id}>
                          <a
                            href={`/agent/attachments/${a.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-sm border bg-background px-2 py-1 text-xs transition-colors hover:bg-muted"
                          >
                            <PaperclipIcon className="size-3 text-muted-foreground" />
                            <span className="max-w-48 truncate">
                              {a.filename}
                            </span>
                            <span className="text-muted-foreground">
                              {formatBytes(a.size)}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>

        {!ticket.mergedInto ? (
          <div className="sticky bottom-0 border-t bg-background p-4 md:px-6">
            <TicketComposer
              ticketId={ticket.id}
              currentStatus={ticket.status}
              requesterName={ticket.requester.name}
              suggestion={suggestion}
              macros={macros}
              macroContext={{
                requesterName: ticket.requester.name,
                agentName: agent.name,
                ticketNumber: ticket.number,
                workspaceName: agent.workspace.name,
              }}
            />
          </div>
        ) : null}
      </section>

      {/* Requester context */}
      <aside className="order-3 hidden border-l p-4 xl:block">
        <div className="flex items-center gap-3">
          <PersonAvatar name={ticket.requester.name} className="size-10" />
          <div className="min-w-0">
            <Link
              href={`/agent/employees/${ticket.requester.id}`}
              className="block truncate font-semibold hover:underline"
            >
              {ticket.requester.name}
            </Link>
            <div className="truncate text-xs text-muted-foreground">
              {ticket.requester.title}
            </div>
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex items-center gap-2 text-muted-foreground">
            <MailIcon className="size-4" />
            <span className="truncate">{ticket.requester.email}</span>
          </li>
          <li className="flex items-center gap-2 text-muted-foreground">
            <BriefcaseIcon className="size-4" />
            <span>{ticket.requester.department}</span>
          </li>
          <li className="flex items-center gap-2 text-muted-foreground">
            <MapPinIcon className="size-4" />
            <span>{ticket.requester.location}</span>
          </li>
        </ul>
        <div className="mt-6">
          <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Other requests ({otherTickets.length})
          </h2>
          {otherTickets.length ? (
            <ul className="space-y-1">
              {otherTickets.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/agent/tickets/${t.number}`}
                    className="block rounded-md p-2 text-sm transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.status} />
                      <span className="text-xs text-muted-foreground">
                        #{t.number}
                      </span>
                    </div>
                    <div className="mt-1 truncate">{t.subject}</div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              This is their first request.
            </p>
          )}
        </div>
      </aside>
    </div>
  )
}
