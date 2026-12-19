"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowUpIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  CornerDownRightIcon,
  InfoIcon,
  MessageSquareTextIcon,
  RotateCcwIcon,
  TicketIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { FlowState, Outcome, Reply } from "@/lib/ai-engine"
import { cn } from "@/lib/utils"
import { escalateTestConversation, testAiAgent } from "./actions"

type Turn =
  | { from: "employee"; text: string }
  | { from: "ai"; replies: Reply[]; outcome?: Outcome; reasoning?: string }

const OUTCOME_LABEL: Record<Outcome, { label: string; className: string }> = {
  answered: {
    label: "Answered from knowledge",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  flow_in_progress: {
    label: "Running Action Flow",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  },
  flow_completed: {
    label: "Action Flow completed",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  escalated: {
    label: "Handed off to a human",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  },
  clarify: {
    label: "Asked for detail",
    className:
      "bg-zinc-100 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300",
  },
}

const PROMPTS = [
  "How do I connect to the VPN?",
  "I forgot my password",
  "How many vacation days do I have left?",
  "I need access to Figma",
  "When is payday?",
  "Can I talk to a person?",
]

function replyText(r: Reply) {
  return r.kind === "text" || r.kind === "action"
    ? r.text
    : r.kind === "source"
      ? `Source: ${r.title}`
      : ""
}

export function Playground({
  aiName,
  greeting,
  hasDrafts,
}: {
  aiName: string
  greeting: string
  hasDrafts: boolean
}) {
  const initialTurns: Turn[] = [
    { from: "ai", replies: [{ kind: "text", text: greeting }] },
  ]
  const [turns, setTurns] = useState<Turn[]>(initialTurns)
  const [flowState, setFlowState] = useState<FlowState | null>(null)
  const [input, setInput] = useState("")
  const [includeDrafts, setIncludeDrafts] = useState(hasDrafts)
  const [escalatedTicket, setEscalatedTicket] = useState<number | null>(null)
  const [pending, startTransition] = useTransition()
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [turns, pending])

  const lastAi = [...turns].reverse().find((t) => t.from === "ai")
  const canEscalate =
    lastAi?.from === "ai" &&
    lastAi.outcome === "escalated" &&
    escalatedTicket === null

  function send(text: string) {
    const message = text.trim()
    if (!message || pending) return
    setInput("")
    setTurns((prev) => [...prev, { from: "employee", text: message }])
    startTransition(async () => {
      const result = await testAiAgent(message, flowState, includeDrafts)
      if ("error" in result) {
        toast.error(result.error)
        return
      }
      setFlowState(result.state)
      setTurns((prev) => [
        ...prev,
        {
          from: "ai",
          replies: result.replies,
          outcome: result.outcome,
          reasoning: result.reasoning,
        },
      ])
    })
  }

  function reset() {
    setTurns(initialTurns)
    setFlowState(null)
    setEscalatedTicket(null)
  }

  function escalate() {
    startTransition(async () => {
      const transcript = turns.map((t) =>
        t.from === "employee"
          ? { from: "employee" as const, text: t.text }
          : {
              from: "ai" as const,
              text: t.replies.map(replyText).filter(Boolean).join("\n"),
            }
      )
      const result = await escalateTestConversation(transcript)
      if ("error" in result) toast.error(result.error)
      else {
        setEscalatedTicket(result.number)
        toast.success(`Ticket #${result.number} created in your queue`)
      }
    })
  }

  return (
    <Card className="flex h-[680px] flex-col gap-0 overflow-hidden py-0 lg:sticky lg:top-28">
      <CardHeader className="border-b py-4">
        <CardTitle className="flex items-center gap-2">
          Test playground
        </CardTitle>
        <CardDescription>
          Chat as an employee. Nothing here reaches real systems.
        </CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={reset}
            aria-label="Restart conversation"
          >
            <RotateCcwIcon />
          </Button>
        </CardAction>
      </CardHeader>

      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto bg-muted/30 p-4"
        aria-live="polite"
      >
        {turns.map((turn, i) =>
          turn.from === "employee" ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[80%] rounded-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                {turn.text}
              </div>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <MessageSquareTextIcon className="size-3.5" />
              </span>
              <div className="max-w-[85%] min-w-0 space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">
                  {aiName}
                </div>
                {turn.replies.map((r, j) => {
                  if (r.kind === "text")
                    return (
                      <div
                        key={j}
                        className="w-fit rounded-md border bg-card px-3.5 py-2 text-sm whitespace-pre-wrap"
                      >
                        {r.text}
                      </div>
                    )
                  if (r.kind === "action")
                    return (
                      <div
                        key={j}
                        className="flex items-start gap-2 rounded-lg border-l-4 border-primary bg-card px-3 py-2 text-xs text-muted-foreground"
                      >
                        <CornerDownRightIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        {r.text}
                      </div>
                    )
                  if (r.kind === "source")
                    return (
                      <Link
                        key={j}
                        href="/agent/knowledge"
                        className="flex w-fit items-center gap-1.5 rounded-md bg-card px-2 py-1 text-xs text-primary ring-1 ring-border hover:underline"
                      >
                        <BookOpenIcon className="size-3" /> {r.title}
                      </Link>
                    )
                  return (
                    <div key={j} className="flex flex-wrap gap-1.5">
                      {r.options.map((o) => (
                        <button
                          key={o}
                          type="button"
                          disabled={pending || i !== turns.length - 1}
                          onClick={() => send(o)}
                          className="rounded-md border border-primary/40 bg-card px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  )
                })}
                {turn.outcome && (
                  <details className="group text-xs">
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 text-muted-foreground">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-medium",
                          OUTCOME_LABEL[turn.outcome].className
                        )}
                      >
                        {OUTCOME_LABEL[turn.outcome].label}
                      </span>
                      <InfoIcon className="size-3" /> Why?
                    </summary>
                    <p className="mt-1.5 rounded-md bg-card p-2 text-muted-foreground ring-1 ring-border">
                      {turn.reasoning}
                    </p>
                  </details>
                )}
              </div>
            </div>
          )
        )}
        {pending && (
          <div className="flex gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <MessageSquareTextIcon className="size-3.5" />
            </span>
            <div className="flex items-center gap-1 rounded-md border bg-card px-3.5 py-3">
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        {canEscalate && (
          <div className="rounded-lg border border-dashed bg-card p-3 text-center text-xs">
            <p className="text-muted-foreground">
              In production this would open a ticket for your team.
            </p>
            <Button
              size="xs"
              variant="outline"
              className="mt-2"
              onClick={escalate}
              disabled={pending}
            >
              <TicketIcon /> Create a test ticket from this chat
            </Button>
          </div>
        )}
        {escalatedTicket !== null && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2Icon className="size-3.5" /> Ticket created.{" "}
            <Link
              href={`/agent/tickets/${escalatedTicket}`}
              className="underline"
            >
              View #{escalatedTicket}
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-3 border-t p-3">
        {turns.length <= 1 && (
          <div className="flex flex-wrap gap-1.5">
            {PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => send(p)}
                className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              flowState
                ? "Type your answer…"
                : "Ask something an employee would…"
            }
            aria-label="Message"
            maxLength={1000}
          />
          <Button
            type="submit"
            size="icon"
            disabled={pending || !input.trim()}
            aria-label="Send"
          >
            <ArrowUpIcon />
          </Button>
        </form>
        <div className="flex items-center gap-2">
          <Switch
            id="drafts"
            size="sm"
            checked={includeDrafts}
            onCheckedChange={setIncludeDrafts}
          />
          <Label
            htmlFor="drafts"
            className="text-xs font-normal text-muted-foreground"
          >
            Include draft Action Flows while testing
          </Label>
        </div>
      </div>
    </Card>
  )
}
