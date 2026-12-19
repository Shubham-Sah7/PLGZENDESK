"use client"

import { useState, useTransition } from "react"
import { CheckCircle2Icon, CheckIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { SlackGlyph, TeamsGlyph } from "@/components/relay/glyphs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { timeAgo } from "@/lib/format"
import type { IntegrationType } from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { connectChannel, disconnectChannel } from "./actions"

type Integration = {
  externalName: string
  defaultChannel: string
  aiAgentEnabled: boolean
  connectedAt: string
}

const META = {
  SLACK: {
    name: "Slack",
    glyph: SlackGlyph,
    blurb:
      "Employees DM the AI agent or ask in a help channel. Hand-offs post updates back in the thread.",
    workspaceLabel: "Slack workspace",
    workspacePlaceholder: "acme.slack.com",
    channelLabel: "Help channel",
    channelPlaceholder: "#it-help",
  },
  TEAMS: {
    name: "Microsoft Teams",
    glyph: TeamsGlyph,
    blurb:
      "Install the AI agent as a Teams app so employees can chat with it 1:1 or in a team channel.",
    workspaceLabel: "Microsoft 365 tenant",
    workspacePlaceholder: "acme.onmicrosoft.com",
    channelLabel: "Team & channel",
    channelPlaceholder: "IT Support › General",
  },
} as const

const STEPS = ["Authorize", "Configure", "Go live"]

export function ChannelCard({
  type,
  integration,
  recommended,
  aiName,
  isAdmin,
}: {
  type: IntegrationType
  integration: Integration | null
  recommended: boolean
  aiName: string
  isAdmin: boolean
}) {
  const meta = META[type]
  const Glyph = meta.glyph
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [authorizing, setAuthorizing] = useState(false)
  const [externalName, setExternalName] = useState(
    integration?.externalName ?? ""
  )
  const [defaultChannel, setDefaultChannel] = useState(
    integration?.defaultChannel ?? ""
  )
  const [aiEnabled, setAiEnabled] = useState(
    integration?.aiAgentEnabled ?? true
  )
  const [pending, startTransition] = useTransition()

  function start() {
    setStep(integration ? 1 : 0)
    setExternalName(integration?.externalName ?? "")
    setDefaultChannel(integration?.defaultChannel ?? "")
    setAiEnabled(integration?.aiAgentEnabled ?? true)
    setOpen(true)
  }

  function authorize() {
    if (!externalName.trim()) {
      toast.error(`Enter your ${meta.workspaceLabel.toLowerCase()}.`)
      return
    }
    setAuthorizing(true)
    // Simulated OAuth consent in the trial sandbox.
    setTimeout(() => {
      setAuthorizing(false)
      setStep(1)
    }, 900)
  }

  function finish() {
    startTransition(async () => {
      const result = await connectChannel({
        type,
        externalName,
        defaultChannel,
        aiAgentEnabled: aiEnabled,
      })
      if ("error" in result) {
        toast.error(result.error)
        return
      }
      setStep(2)
    })
  }

  function disconnect() {
    startTransition(async () => {
      const result = await disconnectChannel(type)
      if ("error" in result) toast.error(result.error)
      else toast.success(`${meta.name} disconnected`)
    })
  }

  return (
    <Card className={cn(recommended && !integration && "border-primary/50")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg border bg-white">
            <Glyph className="size-5" />
          </span>
          {meta.name}
          {integration ? (
            <Badge className="bg-emerald-600 text-white">Connected</Badge>
          ) : recommended ? (
            <Badge variant="secondary">Recommended for you</Badge>
          ) : null}
        </CardTitle>
        <CardDescription>{meta.blurb}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        {integration ? (
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <span className="text-foreground">
                {integration.externalName}
              </span>{" "}
              · {integration.defaultChannel}
            </li>
            <li>
              {integration.aiAgentEnabled
                ? `${aiName} answers first, then hands off`
                : "Messages go straight to your team"}
            </li>
            <li className="text-xs">
              Connected {timeAgo(new Date(integration.connectedAt))}
            </li>
          </ul>
        ) : (
          <p className="text-muted-foreground">
            Takes about 2 minutes. You&apos;ll need admin rights in {meta.name}.
          </p>
        )}
      </CardContent>
      <CardFooter className="mt-auto gap-2">
        {integration ? (
          <>
            <Button variant="outline" onClick={start} disabled={!isAdmin}>
              Settings
            </Button>
            <Button
              variant="ghost"
              onClick={disconnect}
              disabled={pending || !isAdmin}
            >
              Disconnect
            </Button>
          </>
        ) : (
          <Button onClick={start} disabled={!isAdmin}>
            Connect {meta.name}
          </Button>
        )}
      </CardFooter>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Glyph className="size-5" /> Deploy {aiName} to {meta.name}
            </DialogTitle>
            <DialogDescription>
              Step {step + 1} of 3 · {STEPS[step]}
            </DialogDescription>
          </DialogHeader>

          <ol className="flex items-center gap-2" aria-label="Progress">
            {STEPS.map((label, i) => (
              <li
                key={label}
                className="flex flex-1 items-center gap-2 text-xs"
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                    i < step &&
                      "border-primary bg-primary text-primary-foreground",
                    i === step && "border-primary text-primary"
                  )}
                >
                  {i < step ? <CheckIcon className="size-3" /> : i + 1}
                </span>
                <span className={cn(i > step && "text-muted-foreground")}>
                  {label}
                </span>
                {i < STEPS.length - 1 && (
                  <span className="h-px flex-1 bg-border" />
                )}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`${type}-ws`}>{meta.workspaceLabel}</Label>
                <Input
                  id={`${type}-ws`}
                  value={externalName}
                  onChange={(e) => setExternalName(e.target.value)}
                  placeholder={meta.workspacePlaceholder}
                />
              </div>
              <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                Relay will ask for permission to read messages sent to the app,
                post replies, and look up employee profiles. This trial runs in
                a sandbox, so authorizing won&apos;t install anything in{" "}
                {meta.name}.
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`${type}-ch`}>{meta.channelLabel}</Label>
                <Input
                  id={`${type}-ch`}
                  value={defaultChannel}
                  onChange={(e) => setDefaultChannel(e.target.value)}
                  placeholder={meta.channelPlaceholder}
                />
                <p className="text-xs text-muted-foreground">
                  Employees can also message {aiName} directly.
                </p>
              </div>
              <label className="flex items-start justify-between gap-4 rounded-lg border p-3">
                <span>
                  <span className="block text-sm font-medium">
                    Let {aiName} answer first
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Turn off to send every message straight to your ticket
                    queue.
                  </span>
                </span>
                <Switch checked={aiEnabled} onCheckedChange={setAiEnabled} />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2Icon className="size-10 text-emerald-600 dark:text-emerald-400" />
              <div>
                <div className="font-semibold">
                  You&apos;re live in {meta.name}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Announce it in {defaultChannel || "your help channel"}: “Ask{" "}
                  {aiName} anything about IT or HR. It can reset passwords,
                  request access and more.”
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            {step === 0 && (
              <Button onClick={authorize} disabled={authorizing}>
                {authorizing && <Loader2Icon className="animate-spin" />}
                {authorizing ? "Authorizing…" : `Authorize ${meta.name}`}
              </Button>
            )}
            {step === 1 && (
              <Button
                onClick={finish}
                disabled={pending || !defaultChannel.trim()}
              >
                {pending ? "Deploying…" : "Deploy"}
              </Button>
            )}
            {step === 2 && <Button onClick={() => setOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
