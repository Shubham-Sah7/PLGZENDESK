"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowUpIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  CircleDotIcon,
  CornerDownRightIcon,
  ExternalLinkIcon,
  MessageSquareTextIcon,
  RotateCcwIcon,
  TicketIcon,
  UserIcon,
  WorkflowIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  SlackGlyph,
  TeamsGlyph,
  WebPortalGlyph,
} from "@/components/relay/glyphs"
import { PersonAvatar } from "@/components/relay/person-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { FlowState, Outcome, Reply } from "@/lib/ai-engine"
import { cn } from "@/lib/utils"
import {
  employeeConfirmResolved,
  employeeRequestHuman,
  employeeSend,
  employeeTicketUpdates,
  type EmployeeChannel,
} from "./actions"

type Msg =
  | { id: string; from: "employee"; text: string }
  | { id: string; from: "ai"; replies: Reply[]; outcome?: Outcome }
  | { id: string; from: "agent"; author: string; text: string }
  | { id: string; from: "system"; text: string; ticketNumber?: number }

type Event = {
  id: string
  icon: "ai" | "flow" | "kb" | "ticket" | "agent" | "done" | "info"
  text: string
  href?: string
}

const CHANNEL_META: Record<
  EmployeeChannel,
  {
    label: string
    where: string
    glyph: (p: { className?: string }) => React.ReactNode
  }
> = {
  SLACK: {
    label: "Slack",
    where: "Direct message",
    glyph: ({ className }) => <SlackGlyph className={className} />,
  },
  TEAMS: {
    label: "Teams",
    where: "Chat",
    glyph: ({ className }) => <TeamsGlyph className={className} />,
  },
  WEB: {
    label: "Web widget",
    where: "Help center widget",
    glyph: ({ className }) => <WebPortalGlyph className={className} />,
  },
}

const EVENT_ICON = {
  ai: MessageSquareTextIcon,
  flow: WorkflowIcon,
  kb: BookOpenIcon,
  ticket: TicketIcon,
  agent: UserIcon,
  done: CheckCircle2Icon,
  info: CircleDotIcon,
}

const SUGGESTIONS = [
  "I forgot my password",
  "How do I connect to the VPN?",
  "I need access to Figma",
  "How many vacation days do I have left?",
  "Can I talk to a person?",
]

let idSeq = 0
const nid = () => `m${++idSeq}`

function replyText(r: Reply) {
  return r.kind === "text" || r.kind === "action" ? r.text : ""
}

export function EmployeeView({
  requesters,
  aiName,
  greeting,
  aiEnabled,
  workspaceName,
  connected,
  liveFlows,
  articles,
}: {
  requesters: { id: string; name: string; title: string; department: string }[]
  aiName: string
  greeting: string
  aiEnabled: boolean
  workspaceName: string
  connected: { type: "SLACK" | "TEAMS"; name: string; channel: string }[]
  liveFlows: number
  articles: number
}) {
  const greetingMsg = (): Msg[] =>
    aiEnabled
      ? [{ id: nid(), from: "ai", replies: [{ kind: "text", text: greeting }] }]
      : []

  const [requesterId, setRequesterId] = useState(requesters[0]?.id ?? "")
  const [channel, setChannel] = useState<EmployeeChannel>("SLACK")
  const [messages, setMessages] = useState<Msg[]>(greetingMsg)
  const [events, setEvents] = useState<Event[]>([])
  const [flowState, setFlowState] = useState<FlowState | null>(null)
  const [ticketNumber, setTicketNumber] = useState<number | null>(null)
  const [feedbackFor, setFeedbackFor] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const [pending, start] = useTransition()
  const seenReplies = useRef(new Set<string>())
  const lastStatus = useRef<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const requester = requesters.find((r) => r.id === requesterId)
  const meta = CHANNEL_META[channel]
  const integration = connected.find((c) => c.type === channel)
  const started = messages.some((m) => m.from === "employee")

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages, pending])

  // After hand-off, watch the ticket for agent replies.
  useEffect(() => {
    if (!ticketNumber) return
    let cancelled = false
    const poll = async () => {
      const res = await employeeTicketUpdates(ticketNumber)
      if (cancelled || "error" in res) return
      const fresh = res.replies.filter((r) => !seenReplies.current.has(r.id))
      if (fresh.length) {
        fresh.forEach((r) => seenReplies.current.add(r.id))
        setMessages((prev) => [
          ...prev,
          ...fresh.map(
            (r): Msg => ({
              id: r.id,
              from: "agent",
              author: r.author,
              text: r.body,
            })
          ),
        ])
        setEvents((prev) => [
          ...prev,
          ...fresh.map(
            (r): Event => ({
              id: `e-${r.id}`,
              icon: "agent",
              text: `${r.author} replied from the agent workspace`,
            })
          ),
        ])
      }
      if (lastStatus.current && res.status !== lastStatus.current) {
        const label = res.status.toLowerCase().replace("_", "-")
        setEvents((prev) => [
          ...prev,
          {
            id: nid(),
            icon: "info",
            text: `Ticket #${ticketNumber} is now ${label}`,
          },
        ])
        if (res.status === "SOLVED") {
          setMessages((prev) => [
            ...prev,
            {
              id: nid(),
              from: "system",
              text: `Your request #${ticketNumber} was marked solved. Reply here if you still need help.`,
            },
          ])
        }
      }
      lastStatus.current = res.status
    }
    poll()
    const handle = setInterval(poll, 4000)
    return () => {
      cancelled = true
      clearInterval(handle)
    }
  }, [ticketNumber])

  function transcript() {
    // Skip the greeting: tickets should start with the employee's question.
    const firstEmployee = messages.findIndex((m) => m.from === "employee")
    return messages
      .slice(firstEmployee < 0 ? messages.length : firstEmployee)
      .filter((m) => m.from === "employee" || m.from === "ai")
      .map((m) =>
        m.from === "employee"
          ? { from: "employee" as const, text: m.text }
          : {
              from: "ai" as const,
              text:
                m.from === "ai"
                  ? m.replies.map(replyText).filter(Boolean).join("\n")
                  : "",
            }
      )
  }

  function reset(nextRequester = requesterId) {
    setRequesterId(nextRequester)
    setMessages(greetingMsg())
    setEvents([])
    setFlowState(null)
    setTicketNumber(null)
    setFeedbackFor(null)
    seenReplies.current = new Set()
    lastStatus.current = null
  }

  function handedOff(number: number, why: string) {
    setTicketNumber(number)
    setMessages((prev) => [
      ...prev,
      {
        id: nid(),
        from: "system",
        text: `Request #${number} created. Someone from the team will reply here.`,
        ticketNumber: number,
      },
    ])
    setEvents((prev) => [
      ...prev,
      {
        id: nid(),
        icon: "ticket",
        text: `${why}: ticket #${number} created in the team's queue`,
        href: `/agent/tickets/${number}`,
      },
    ])
  }

  function send(raw: string) {
    const text = raw.trim()
    if (!text || pending) return
    if (!requester) {
      toast.error("Add a customer first, then chat as them.")
      return
    }
    setInput("")
    setFeedbackFor(null)
    const history = transcript()
    setMessages((prev) => [...prev, { id: nid(), from: "employee", text }])
    start(async () => {
      const res = await employeeSend({
        requesterId,
        channel,
        message: text,
        state: flowState,
        transcript: history,
        ticketNumber,
        isFirst: !started,
      })
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      if (res.kind === "ticket-reply") {
        setEvents((prev) => [
          ...prev,
          {
            id: nid(),
            icon: "info",
            text: `Message added to ticket #${res.ticketNumber}`,
            href: `/agent/tickets/${res.ticketNumber}`,
          },
        ])
        return
      }
      if (res.kind === "direct-ticket") {
        handedOff(res.ticketNumber, "AI agent is off")
        return
      }
      const { result } = res
      setFlowState(result.state)
      const aiId = nid()
      setMessages((prev) => [
        ...prev,
        {
          id: aiId,
          from: "ai",
          replies: result.replies,
          outcome: result.outcome,
        },
      ])
      const source = result.replies.find((r) => r.kind === "source")
      setEvents((prev) => [
        ...prev,
        {
          id: nid(),
          icon:
            result.outcome === "flow_in_progress" ||
            result.outcome === "flow_completed"
              ? "flow"
              : source
                ? "kb"
                : "ai",
          text: result.reasoning,
        },
      ])
      if (res.ticketNumber) handedOff(res.ticketNumber, "Handed off")
      if (
        result.outcome === "answered" ||
        result.outcome === "flow_completed"
      ) {
        setFeedbackFor(aiId)
      }
    })
  }

  function confirmResolved() {
    setFeedbackFor(null)
    setMessages((prev) => [
      ...prev,
      { id: nid(), from: "employee", text: "That solved it, thanks!" },
    ])
    start(async () => {
      await employeeConfirmResolved()
      setEvents((prev) => [
        ...prev,
        {
          id: nid(),
          icon: "done",
          text: "Resolved by the AI agent. No ticket needed, counted as an automated resolution",
        },
      ])
    })
  }

  function requestHuman() {
    setFeedbackFor(null)
    const history = transcript()
    setMessages((prev) => [
      ...prev,
      { id: nid(), from: "employee", text: "I'd like to talk to a person." },
    ])
    start(async () => {
      const res = await employeeRequestHuman({
        requesterId,
        channel,
        transcript: [
          ...history,
          { from: "employee", text: "I'd like to talk to a person." },
        ],
      })
      if ("error" in res) toast.error(res.error)
      else handedOff(res.ticketNumber, "Employee asked for a person")
    })
  }

  const lastMsg = messages[messages.length - 1]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Chat as</span>
          <Select
            value={requesterId}
            onValueChange={(v) => reset(v)}
            disabled={!requesters.length}
          >
            <SelectTrigger className="w-60" aria-label="Employee">
              <SelectValue placeholder="No employees yet" />
            </SelectTrigger>
            <SelectContent>
              {requesters.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                  <span className="text-muted-foreground">
                    {" "}
                    · {r.department}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          value={channel}
          onValueChange={(v) => v && setChannel(v as EmployeeChannel)}
          aria-label="Channel"
        >
          {(Object.keys(CHANNEL_META) as EmployeeChannel[]).map((c) => {
            const M = CHANNEL_META[c]
            return (
              <ToggleGroupItem key={c} value={c} className="gap-1.5 px-3">
                <M.glyph className="size-3.5" />
                {M.label}
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => reset()}
        >
          <RotateCcwIcon /> Start over
        </Button>
      </div>

      {channel !== "WEB" && !integration ? (
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {`${meta.label} isn't connected yet, so this is a preview of how it will work. `}
          <Link
            href="/agent/channels"
            className="font-medium text-foreground underline underline-offset-2"
          >
            Connect {meta.label}
          </Link>
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-label={`${meta.label} conversation`}
          className="flex h-[620px] flex-col overflow-hidden rounded-md border bg-card"
        >
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <span className="flex size-8 items-center justify-center rounded-md bg-[#2f3941] text-sm font-semibold text-white">
              {aiName.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                {aiName}
                <span className="rounded-sm bg-muted px-1 text-[10px] font-medium text-muted-foreground uppercase">
                  App
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <meta.glyph className="size-3" />
                {integration
                  ? `${integration.name} · ${meta.where}`
                  : `${workspaceName} · ${meta.where}`}
              </div>
            </div>
            {requester ? (
              <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                <PersonAvatar name={requester.name} className="size-6" />
                {requester.name}
              </div>
            ) : null}
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5"
            aria-live="polite"
          >
            {!aiEnabled && messages.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground">
                The AI agent is off, so every message goes straight to your team
                as a ticket.
              </p>
            ) : null}

            {messages.map((m) => {
              if (m.from === "system")
                return (
                  <div
                    key={m.id}
                    className="mx-auto flex max-w-md items-start gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs"
                  >
                    <TicketIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span className="flex-1">{m.text}</span>
                    {m.ticketNumber ? (
                      <Link
                        href={`/agent/tickets/${m.ticketNumber}`}
                        className="inline-flex shrink-0 items-center gap-1 font-medium underline-offset-2 hover:underline"
                      >
                        Open as agent <ExternalLinkIcon className="size-3" />
                      </Link>
                    ) : null}
                  </div>
                )
              const isEmployee = m.from === "employee"
              const name = isEmployee
                ? (requester?.name ?? "Employee")
                : m.from === "agent"
                  ? m.author
                  : aiName
              return (
                <div key={m.id} className="flex gap-3">
                  {isEmployee ? (
                    <PersonAvatar name={name} className="size-8 shrink-0" />
                  ) : m.from === "agent" ? (
                    <PersonAvatar name={name} className="size-8 shrink-0" />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#2f3941] text-xs font-semibold text-white">
                      {aiName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-baseline gap-2 text-sm">
                      <span className="font-semibold">{name}</span>
                      {m.from === "ai" ? (
                        <span className="text-[11px] text-muted-foreground">
                          AI agent
                        </span>
                      ) : m.from === "agent" ? (
                        <span className="text-[11px] text-muted-foreground">
                          Support team
                        </span>
                      ) : null}
                    </div>
                    {m.from === "ai" ? (
                      m.replies.map((r, j) => {
                        if (r.kind === "text")
                          return (
                            <p key={j} className="text-sm whitespace-pre-wrap">
                              {r.text}
                            </p>
                          )
                        if (r.kind === "action")
                          return (
                            <div
                              key={j}
                              className="flex items-start gap-2 border-l-2 border-primary pl-3 text-xs text-muted-foreground"
                            >
                              <CornerDownRightIcon className="mt-0.5 size-3.5 shrink-0" />
                              {r.text}
                            </div>
                          )
                        if (r.kind === "source")
                          return (
                            <div
                              key={j}
                              className="flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 text-xs text-muted-foreground"
                            >
                              <BookOpenIcon className="size-3" /> {r.title}
                            </div>
                          )
                        return (
                          <div key={j} className="flex flex-wrap gap-1.5 pt-1">
                            {r.options.map((o) => (
                              <Button
                                key={o}
                                size="xs"
                                variant="outline"
                                disabled={pending || lastMsg?.id !== m.id}
                                onClick={() => send(o)}
                              >
                                {o}
                              </Button>
                            ))}
                          </div>
                        )
                      })
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{m.text}</p>
                    )}
                    {feedbackFor === m.id ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1.5">
                        <span className="text-xs text-muted-foreground">
                          Did that solve it?
                        </span>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={confirmResolved}
                          disabled={pending}
                        >
                          Yes, thanks
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={requestHuman}
                          disabled={pending}
                        >
                          No, talk to a person
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}

            {pending ? (
              <div className="flex items-center gap-1 pl-11">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            ) : null}
          </div>

          {!started ? (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {SUGGESTIONS.map((s) => (
                <Button
                  key={s}
                  size="xs"
                  variant="secondary"
                  onClick={() => send(s)}
                  disabled={pending || !requester}
                >
                  {s}
                </Button>
              ))}
            </div>
          ) : null}

          <form
            className="flex gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                ticketNumber
                  ? `Reply on request #${ticketNumber}…`
                  : flowState
                    ? "Type your answer…"
                    : `Message ${aiName}`
              }
              aria-label="Message as employee"
              maxLength={1000}
              disabled={!requester}
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={pending || !input.trim() || !requester}
            >
              <ArrowUpIcon />
            </Button>
          </form>
        </section>

        <aside className="space-y-4">
          <div className="rounded-md border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Behind the scenes</h2>
              <p className="text-xs text-muted-foreground">
                What your service desk did with each message.
              </p>
            </div>
            {events.length ? (
              <ol className="max-h-[360px] space-y-3 overflow-y-auto p-4">
                {events.map((e) => {
                  const Icon = EVENT_ICON[e.icon]
                  return (
                    <li key={e.id} className="flex gap-2.5 text-xs">
                      <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <span className="flex-1">
                        {e.text}
                        {e.href ? (
                          <>
                            {" "}
                            <Link
                              href={e.href}
                              className="font-medium underline underline-offset-2"
                            >
                              View
                            </Link>
                          </>
                        ) : null}
                      </span>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="p-4 text-xs text-muted-foreground">
                Send a message to see how the AI agent decides: knowledge
                answer, Action Flow, or hand-off to your team.
              </p>
            )}
          </div>

          <div className="space-y-2 rounded-md border bg-card p-4 text-xs">
            <h2 className="text-sm font-semibold">What employees get</h2>
            <Row
              ok={aiEnabled}
              label={aiEnabled ? `${aiName} is answering` : "AI agent is off"}
              href="/agent/ai-agent"
              action={aiEnabled ? "Edit" : "Turn on"}
            />
            <Row
              ok={articles > 0}
              label={`${articles} published ${articles === 1 ? "article" : "articles"}`}
              href="/agent/knowledge"
              action={articles ? "Manage" : "Add one"}
            />
            <Row
              ok={liveFlows > 0}
              label={
                liveFlows
                  ? `${liveFlows} live Action ${liveFlows === 1 ? "Flow" : "Flows"}`
                  : "No live Action Flows yet"
              }
              href="/agent/flows"
              action={liveFlows ? "Manage" : "Publish one"}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}

function Row({
  ok,
  label,
  href,
  action,
}: {
  ok: boolean
  label: string
  href: string
  action: string
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          ok ? "bg-emerald-500" : "bg-amber-500"
        )}
      />
      <span className="flex-1">{label}</span>
      <Link
        href={href}
        className="font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        {action}
      </Link>
    </div>
  )
}
