"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  BellIcon,
  CornerDownRightIcon,
  DatabaseIcon,
  HelpCircleIcon,
  MessageSquareIcon,
  MessageSquareTextIcon,
  PlayIcon,
  PlusIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  TicketIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { respond, type FlowState, type Reply } from "@/lib/ai-engine"
import { CATEGORY_LABEL, PRIORITY_LABEL } from "@/lib/constants"
import {
  APPROVERS,
  LOOKUP_SYSTEMS,
  STEP_META,
  STEP_TYPES,
  createStep,
  validateFlow,
  type FlowStep,
  type StepType,
} from "@/lib/flows"
import type {
  AiTone,
  FlowStatus,
  TicketCategory,
  TicketPriority,
} from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { deleteFlow, saveFlow, setFlowStatus } from "../actions"

const STEP_ICON: Record<StepType, typeof MessageSquareIcon> = {
  MESSAGE: MessageSquareIcon,
  ASK: HelpCircleIcon,
  LOOKUP: DatabaseIcon,
  APPROVAL: ShieldCheckIcon,
  CREATE_TICKET: TicketIcon,
  NOTIFY: BellIcon,
}

type EditorFlow = {
  id: string
  name: string
  description: string
  category: TicketCategory
  triggers: string[]
  steps: FlowStep[]
  status: FlowStatus
}

function StepFields({
  step,
  onChange,
}: {
  step: FlowStep
  onChange: (s: FlowStep) => void
}) {
  const hint = (
    <p className="text-[11px] text-muted-foreground">
      Use {"{{field}}"} to insert an answer from an earlier step.
    </p>
  )
  switch (step.type) {
    case "MESSAGE":
      return (
        <div className="grid gap-1.5">
          <Textarea
            value={step.text}
            onChange={(e) => onChange({ ...step, text: e.target.value })}
            placeholder="What should the AI agent say?"
            rows={2}
          />
          {hint}
        </div>
      )
    case "ASK":
      return (
        <div className="grid gap-3">
          <Input
            value={step.question}
            onChange={(e) => onChange({ ...step, question: e.target.value })}
            placeholder="Question to ask the employee"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label className="text-xs">Save answer as</Label>
              <Input
                value={step.field}
                onChange={(e) =>
                  onChange({
                    ...step,
                    field: e.target.value.replace(/[^\w-]/g, "_").toLowerCase(),
                  })
                }
                placeholder="e.g. app_name"
                className="font-mono text-xs"
              />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">
                Quick replies (comma separated, optional)
              </Label>
              <Input
                defaultValue={step.options.join(", ")}
                onBlur={(e) =>
                  onChange({
                    ...step,
                    options: e.target.value
                      .split(",")
                      .map((o) => o.trim())
                      .filter(Boolean)
                      .slice(0, 8),
                  })
                }
                placeholder="Okta, VPN, Google"
              />
            </div>
          </div>
        </div>
      )
    case "LOOKUP":
      return (
        <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
          <Select
            value={step.system}
            onValueChange={(system) => onChange({ ...step, system })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOOKUP_SYSTEMS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="grid gap-1.5">
            <Input
              value={step.action}
              onChange={(e) => onChange({ ...step, action: e.target.value })}
              placeholder="e.g. Assign the {{app}} app to the employee"
            />
            {hint}
          </div>
        </div>
      )
    case "APPROVAL":
      return (
        <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
          <Select
            value={step.approver}
            onValueChange={(approver) => onChange({ ...step, approver })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APPROVERS.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={step.reason}
            onChange={(e) => onChange({ ...step, reason: e.target.value })}
            placeholder="What the approver sees, e.g. Access to {{app}}"
          />
        </div>
      )
    case "CREATE_TICKET":
      return (
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <Input
            value={step.subject}
            onChange={(e) => onChange({ ...step, subject: e.target.value })}
            placeholder="Ticket subject, e.g. Prepare laptop for {{new_hire}}"
          />
          <Select
            value={step.priority}
            onValueChange={(p) =>
              onChange({ ...step, priority: p as TicketPriority })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    case "NOTIFY":
      return (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
            <Select
              value={step.channel}
              onValueChange={(c) =>
                onChange({ ...step, channel: c as "SLACK" | "TEAMS" })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SLACK">Slack</SelectItem>
                <SelectItem value="TEAMS">Teams</SelectItem>
              </SelectContent>
            </Select>
            <Input
              value={step.target}
              onChange={(e) => onChange({ ...step, target: e.target.value })}
              placeholder="#channel"
            />
          </div>
          <Input
            value={step.text}
            onChange={(e) => onChange({ ...step, text: e.target.value })}
            placeholder="Message to post"
          />
        </div>
      )
  }
}

function FlowPreview({
  flow,
  ai,
}: {
  flow: EditorFlow
  ai: {
    name: string
    tone: AiTone
    escalationMessage: string
    greeting: string
  }
}) {
  type Turn =
    | { from: "employee"; text: string }
    | { from: "ai"; replies: Reply[] }
  const [turns, setTurns] = useState<Turn[]>([])
  const [state, setState] = useState<FlowState | null>(null)
  const [input, setInput] = useState("")

  const config = { ...ai, useKnowledge: false, useFlows: true }
  const engineFlow = {
    id: flow.id,
    name: flow.name,
    triggers: flow.triggers,
    steps: flow.steps,
  }

  function send(text: string) {
    const message = text.trim()
    if (!message) return
    setInput("")
    const result = respond(message, state, config, {
      articles: [],
      flows: [engineFlow],
    })
    setState(result.state)
    setTurns((t) => [
      ...t,
      { from: "employee", text: message },
      { from: "ai", replies: result.replies },
    ])
  }

  function reset() {
    setTurns([])
    setState(null)
  }

  const sampleTrigger = flow.triggers.find((t) => t.trim())

  return (
    <Card className="flex h-[620px] flex-col gap-0 overflow-hidden py-0 lg:sticky lg:top-28">
      <CardHeader className="border-b py-4">
        <CardTitle className="flex items-center gap-2 text-sm">
          <PlayIcon className="size-4 text-primary" /> Live preview
        </CardTitle>
        <CardDescription className="text-xs">
          Runs your unsaved changes. Nothing is sent anywhere.
        </CardDescription>
      </CardHeader>
      <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4 text-sm">
        {turns.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
            <MessageSquareTextIcon className="size-8" />
            <p className="max-w-60 text-xs">
              Type something an employee would say to see if this flow triggers.
            </p>
            {sampleTrigger && (
              <Button
                size="xs"
                variant="outline"
                onClick={() => send(sampleTrigger)}
              >
                Try “{sampleTrigger}”
              </Button>
            )}
          </div>
        )}
        {turns.map((t, i) =>
          t.from === "employee" ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[85%] rounded-md bg-primary px-3 py-1.5 text-primary-foreground">
                {t.text}
              </div>
            </div>
          ) : (
            <div key={i} className="space-y-1.5">
              {t.replies.map((r, j) =>
                r.kind === "text" ? (
                  <div
                    key={j}
                    className="w-fit max-w-[85%] rounded-md border bg-card px-3 py-1.5"
                  >
                    {r.text}
                  </div>
                ) : r.kind === "action" ? (
                  <div
                    key={j}
                    className="flex items-start gap-2 rounded-lg border-l-4 border-primary bg-card px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    <CornerDownRightIcon className="mt-0.5 size-3 shrink-0 text-primary" />{" "}
                    {r.text}
                  </div>
                ) : r.kind === "options" ? (
                  <div key={j} className="flex flex-wrap gap-1.5">
                    {r.options.map((o) => (
                      <button
                        key={o}
                        type="button"
                        disabled={i !== turns.length - 1}
                        onClick={() => send(o)}
                        className="rounded-md border border-primary/40 bg-card px-2.5 py-0.5 text-xs text-primary hover:bg-primary/10 disabled:opacity-50"
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                ) : null
              )}
            </div>
          )
        )}
      </div>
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
          placeholder={state ? "Your answer…" : "Say something…"}
          aria-label="Preview message"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={reset}
          aria-label="Restart preview"
        >
          <RotateCcwIcon />
        </Button>
      </form>
    </Card>
  )
}

export function FlowEditor({
  flow: initial,
  ai,
}: {
  flow: EditorFlow
  ai: {
    name: string
    tone: AiTone
    greeting: string
    escalationMessage: string
  }
}) {
  const [flow, setFlow] = useState<EditorFlow>(initial)
  const [triggerDraft, setTriggerDraft] = useState("")
  const [saving, startSaving] = useTransition()
  const [publishing, startPublishing] = useTransition()

  const dirty = useMemo(
    () => JSON.stringify(flow) !== JSON.stringify(initial),
    [flow, initial]
  )
  const problems = useMemo(() => validateFlow(flow), [flow])
  const isLive = initial.status === "LIVE"

  const update = (patch: Partial<EditorFlow>) =>
    setFlow((f) => ({ ...f, ...patch }))
  const updateStep = (index: number, step: FlowStep) =>
    setFlow((f) => ({
      ...f,
      steps: f.steps.map((s, i) => (i === index ? step : s)),
    }))
  const moveStep = (index: number, dir: -1 | 1) =>
    setFlow((f) => {
      const steps = [...f.steps]
      const target = index + dir
      if (target < 0 || target >= steps.length) return f
      ;[steps[index], steps[target]] = [steps[target]!, steps[index]!]
      return { ...f, steps }
    })
  const removeStep = (index: number) =>
    setFlow((f) => ({ ...f, steps: f.steps.filter((_, i) => i !== index) }))
  const addStep = (type: StepType) =>
    setFlow((f) => ({ ...f, steps: [...f.steps, createStep(type)] }))

  function addTrigger() {
    const t = triggerDraft.trim()
    if (!t || flow.triggers.includes(t)) return setTriggerDraft("")
    update({ triggers: [...flow.triggers, t] })
    setTriggerDraft("")
  }

  function save() {
    startSaving(async () => {
      const result = await saveFlow(flow.id, flow)
      if ("error" in result) toast.error(result.error)
      else toast.success("Flow saved")
    })
  }

  function togglePublish(live: boolean) {
    if (dirty) {
      toast.error("Save your changes before publishing.")
      return
    }
    startPublishing(async () => {
      const result = await setFlowStatus(flow.id, live)
      if ("error" in result) toast.error(result.error)
      else
        toast.success(
          live
            ? `“${flow.name}” is live. ${ai.name} will use it now.`
            : "Flow moved back to draft"
        )
    })
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 text-muted-foreground"
            asChild
          >
            <Link href="/agent/flows">
              <ArrowLeftIcon /> Action Flows
            </Link>
          </Button>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {flow.name || "Untitled flow"}
            </h1>
            <Badge variant={isLive ? "default" : "secondary"}>
              {isLive ? "Live" : "Draft"}
            </Badge>
            {dirty && (
              <span className="text-xs text-muted-foreground">
                Unsaved changes
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Delete flow">
                <Trash2Icon />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this flow?</AlertDialogTitle>
                <AlertDialogDescription>
                  {ai.name} will stop using “{flow.name}”. This can&apos;t be
                  undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => deleteFlow(flow.id)}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button variant="outline" onClick={save} disabled={!dirty || saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
          <label className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm">
            <Switch
              checked={isLive}
              disabled={publishing || (!isLive && problems.length > 0)}
              onCheckedChange={togglePublish}
              aria-label="Publish flow"
            />
            {isLive ? "Published" : "Publish"}
          </label>
        </div>
      </div>

      {problems.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-500/40 dark:bg-amber-500/10">
          <div className="flex items-center gap-2 font-medium text-amber-900 dark:text-amber-300">
            <AlertCircleIcon className="size-4" /> Fix {problems.length}{" "}
            {problems.length === 1 ? "thing" : "things"} before publishing
          </div>
          <ul className="mt-2 list-disc space-y-0.5 pl-6 text-amber-900/80 dark:text-amber-200/80">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                <div className="grid gap-2">
                  <Label htmlFor="flow-name">Name</Label>
                  <Input
                    id="flow-name"
                    value={flow.name}
                    onChange={(e) => update({ name: e.target.value })}
                    maxLength={80}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Category</Label>
                  <Select
                    value={flow.category}
                    onValueChange={(v) =>
                      update({ category: v as TicketCategory })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="flow-desc">Description</Label>
                <Input
                  id="flow-desc"
                  value={flow.description}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="What does this flow do? Visible to your team only."
                  maxLength={300}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>When should it run?</CardTitle>
              <CardDescription>
                Phrases employees might say. {ai.name} starts this flow when a
                message closely matches one.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {flow.triggers.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1 text-sm text-primary"
                  >
                    “{t}”
                    <button
                      type="button"
                      aria-label={`Remove trigger ${t}`}
                      onClick={() =>
                        update({
                          triggers: flow.triggers.filter((x) => x !== t),
                        })
                      }
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  addTrigger()
                }}
              >
                <Input
                  value={triggerDraft}
                  onChange={(e) => setTriggerDraft(e.target.value)}
                  placeholder="e.g. I can't log in"
                  maxLength={80}
                />
                <Button
                  type="submit"
                  variant="outline"
                  disabled={!triggerDraft.trim()}
                >
                  Add
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Steps</CardTitle>
              <CardDescription>
                Run in order. A question pauses the flow until the employee
                answers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-3">
                {flow.steps.map((step, index) => {
                  const Icon = STEP_ICON[step.type]
                  return (
                    <li
                      key={step.id}
                      className="relative rounded-md border bg-card p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-xs text-primary">
                            {index + 1}
                          </span>
                          <Icon className="size-4 text-muted-foreground" />
                          {STEP_META[step.type].label}
                        </div>
                        <div className="flex items-center">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => moveStep(index, -1)}
                            disabled={index === 0}
                            aria-label="Move step up"
                          >
                            <ArrowUpIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => moveStep(index, 1)}
                            disabled={index === flow.steps.length - 1}
                            aria-label="Move step down"
                          >
                            <ArrowDownIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => removeStep(index)}
                            aria-label="Remove step"
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </div>
                      <StepFields
                        step={step}
                        onChange={(s) => updateStep(index, s)}
                      />
                    </li>
                  )
                })}
              </ol>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full border-dashed",
                      flow.steps.length > 0 && "mt-3"
                    )}
                  >
                    <PlusIcon /> Add step
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-72">
                  {STEP_TYPES.map((type) => {
                    const Icon = STEP_ICON[type]
                    return (
                      <DropdownMenuItem
                        key={type}
                        onSelect={() => addStep(type)}
                        className="items-start gap-3 py-2"
                      >
                        <Icon className="mt-0.5 size-4" />
                        <div>
                          <div className="text-sm font-medium">
                            {STEP_META[type].label}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {STEP_META[type].description}
                          </div>
                        </div>
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </CardContent>
          </Card>
        </div>

        <FlowPreview flow={flow} ai={ai} />
      </div>
    </div>
  )
}
