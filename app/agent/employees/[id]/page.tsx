import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  Building2Icon,
  ClockIcon,
  MailIcon,
  MapPinIcon,
  PlusIcon,
} from "lucide-react"

import { PersonAvatar } from "@/components/relay/person-avatar"
import { CompactTicketList } from "@/components/relay/ticket-list"
import { NewTicketDialog } from "@/app/agent/tickets/new-ticket-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { UNSOLVED_STATUSES } from "@/lib/constants"
import { timeAgo } from "@/lib/format"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { slaFor } from "@/lib/sla"
import { CustomerActions } from "./customer-actions"

type Params = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: "Customer" }

export default async function CustomerPage({ params }: Params) {
  const agent = await requireAgent()
  const { id } = await params
  if (id === "first") {
    const first = await prisma.requester.findFirst({
      where: { workspaceId: agent.workspaceId },
      orderBy: { name: "asc" },
      select: { id: true },
    })
    redirect(first ? `/agent/employees/${first.id}` : "/agent/employees")
  }
  const customer = await prisma.requester.findFirst({
    where: { id, workspaceId: agent.workspaceId },
    include: {
      organization: { select: { id: true, name: true } },
      tickets: {
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          number: true,
          subject: true,
          status: true,
          priority: true,
          createdAt: true,
          updatedAt: true,
          aiResolved: true,
          messages: {
            select: { authorType: true, isInternal: true, createdAt: true },
          },
        },
      },
    },
  })
  if (!customer) notFound()

  const organizations = await prisma.organization.findMany({
    where: { workspaceId: agent.workspaceId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })

  const tickets = customer.tickets.map(({ messages, ...t }) => ({
    ...t,
    sla: slaFor(t, messages),
  }))
  const open = tickets.filter((t) => UNSOLVED_STATUSES.includes(t.status))
  const aiResolved = tickets.filter((t) => t.aiResolved).length
  const stats = [
    { label: "Requests", value: tickets.length },
    { label: "Open", value: open.length },
    { label: "Solved by AI agent", value: aiResolved },
    {
      label: "Last request",
      value: tickets[0] ? timeAgo(tickets[0].createdAt) : "None",
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        asChild
      >
        <Link href="/agent/employees">
          <ArrowLeftIcon /> Customers
        </Link>
      </Button>

      <div className="flex flex-wrap items-start gap-4">
        <PersonAvatar name={customer.name} className="size-14 text-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {customer.name}
            </h1>
            {customer.suspended ? (
              <Badge variant="destructive">Suspended</Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {customer.title}
            {customer.department ? ` · ${customer.department}` : ""}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <MailIcon className="size-4" /> {customer.email}
            </li>
            {customer.organization ? (
              <li className="flex items-center gap-1.5">
                <Building2Icon className="size-4" />
                <Link
                  href={`/agent/organizations/${customer.organization.id}`}
                  className="hover:text-foreground hover:underline"
                >
                  {customer.organization.name}
                </Link>
              </li>
            ) : null}
            {customer.location && customer.location !== "—" ? (
              <li className="flex items-center gap-1.5">
                <MapPinIcon className="size-4" /> {customer.location}
              </li>
            ) : null}
            <li className="flex items-center gap-1.5">
              <ClockIcon className="size-4" /> {customer.timezone}
            </li>
            <li className="flex items-center gap-1.5">
              <BriefcaseIcon className="size-4" /> Customer since{" "}
              {customer.createdAt.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}
            </li>
          </ul>
          {customer.tags.length ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {customer.tags.map((t) => (
                <Badge key={t} variant="secondary">
                  {t}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <NewTicketDialog
            requesters={[
              { id: customer.id, name: customer.name, email: customer.email },
            ]}
            defaultRequesterId={customer.id}
            trigger={
              <Button size="sm" disabled={customer.suspended}>
                <PlusIcon /> New ticket
              </Button>
            }
          />
          <CustomerActions
            customer={{
              id: customer.id,
              name: customer.name,
              email: customer.email,
              tags: customer.tags,
              timezone: customer.timezone,
              organizationId: customer.organizationId,
              suspended: customer.suspended,
            }}
            organizations={organizations}
          />
        </div>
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

      <section className="rounded-md border bg-card">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          Requests ({tickets.length})
        </h2>
        <CompactTicketList
          tickets={tickets}
          empty={`${customer.name.split(" ")[0]} hasn't asked for help yet.`}
        />
      </section>
    </div>
  )
}
