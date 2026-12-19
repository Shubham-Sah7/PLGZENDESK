import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeftIcon, Building2Icon, GlobeIcon } from "lucide-react"

import { PersonAvatar } from "@/components/relay/person-avatar"
import { CompactTicketList } from "@/components/relay/ticket-list"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { UNSOLVED_STATUSES } from "@/lib/constants"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { slaFor } from "@/lib/sla"
import { OrganizationActions } from "./organization-actions"

type Params = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: "Organization" }

export default async function OrganizationPage({ params }: Params) {
  const agent = await requireAgent()
  const { id } = await params
  if (id === "first") {
    const first = await prisma.organization.findFirst({
      where: { workspaceId: agent.workspaceId },
      orderBy: { name: "asc" },
      select: { id: true },
    })
    redirect(first ? `/agent/organizations/${first.id}` : "/agent/organizations")
  }
  const org = await prisma.organization.findFirst({
    where: { id, workspaceId: agent.workspaceId },
    include: {
      requesters: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          title: true,
          email: true,
          suspended: true,
          _count: { select: { tickets: true } },
        },
      },
    },
  })
  if (!org) notFound()

  const rawTickets = await prisma.ticket.findMany({
    where: {
      workspaceId: agent.workspaceId,
      deletedAt: null,
      requester: { organizationId: org.id },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      subject: true,
      status: true,
      priority: true,
      createdAt: true,
      updatedAt: true,
      requester: { select: { name: true } },
      messages: {
        select: { authorType: true, isInternal: true, createdAt: true },
      },
    },
  })
  const tickets = rawTickets.map(({ messages, requester, ...t }) => ({
    ...t,
    requesterName: requester.name,
    sla: slaFor(t, messages),
  }))
  const open = tickets.filter((t) => UNSOLVED_STATUSES.includes(t.status))
  const breached = tickets.filter((t) => t.sla?.level === "breached").length

  const stats = [
    { label: "People", value: org.requesters.length },
    { label: "Requests", value: tickets.length },
    { label: "Open", value: open.length },
    { label: "Overdue replies", value: breached },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        asChild
      >
        <Link href="/agent/organizations">
          <ArrowLeftIcon /> Organizations
        </Link>
      </Button>

      <div className="flex flex-wrap items-start gap-4">
        <span className="flex size-14 items-center justify-center rounded-md border bg-muted">
          <Building2Icon className="size-6 text-muted-foreground" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{org.name}</h1>
          {org.domain ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <GlobeIcon className="size-4" /> {org.domain}
            </p>
          ) : null}
          {org.tags.length ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {org.tags.map((t) => (
                <Badge key={t} variant="secondary">
                  {t}
                </Badge>
              ))}
            </div>
          ) : null}
          {org.notes ? (
            <p className="mt-3 max-w-2xl text-sm whitespace-pre-line text-muted-foreground">
              {org.notes}
            </p>
          ) : null}
        </div>
        <OrganizationActions
          org={{
            id: org.id,
            name: org.name,
            domain: org.domain ?? "",
            tags: org.tags,
            notes: org.notes ?? "",
          }}
        />
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card p-4">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-md border bg-card">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">
            Requests ({tickets.length})
          </h2>
          <CompactTicketList
            tickets={tickets}
            empty="No one from this organization has asked for help yet."
          />
        </section>
        <section className="rounded-md border bg-card">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">
            People ({org.requesters.length})
          </h2>
          {org.requesters.length ? (
            <ul className="divide-y">
              {org.requesters.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/agent/employees/${r.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40"
                  >
                    <PersonAvatar name={r.name} className="size-7" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {r.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {r.title}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {r._count.tickets}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">
              Assign customers to this organization from their profile.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
