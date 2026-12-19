"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { TONE_DESCRIPTION, TONE_LABEL } from "@/lib/constants"
import type { AiTone } from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { updateAiAgent } from "./actions"

type Settings = {
  name: string
  tone: AiTone
  greeting: string
  escalationMessage: string
  enabled: boolean
  useKnowledge: boolean
  useFlows: boolean
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <Label htmlFor={id} className="font-medium">
          {title}
        </Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export function AiAgentSettings({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial)
  const [pending, startTransition] = useTransition()
  const dirty = JSON.stringify(s) !== JSON.stringify(initial)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setS((prev) => ({ ...prev, [k]: v }))

  function save() {
    startTransition(async () => {
      const result = await updateAiAgent(s)
      if ("error" in result) toast.error(result.error)
      else toast.success("AI agent updated. Try it in the playground.")
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Persona &amp; behaviour</CardTitle>
        <CardDescription>
          Changes apply to the playground immediately after saving.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-2">
          <Label htmlFor="ai-name">Name</Label>
          <Input
            id="ai-name"
            value={s.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={30}
            className="max-w-xs"
          />
        </div>

        <div className="grid gap-2">
          <Label>Tone of voice</Label>
          <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(TONE_LABEL) as AiTone[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={s.tone === t}
                onClick={() => set("tone", t)}
                className={cn(
                  "rounded-lg border p-3 text-left text-sm transition-colors hover:border-primary/50",
                  s.tone === t &&
                    "border-primary bg-primary/5 ring-1 ring-primary"
                )}
              >
                <div className="font-medium">{TONE_LABEL[t]}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {TONE_DESCRIPTION[t]}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="ai-greeting">Greeting</Label>
          <Textarea
            id="ai-greeting"
            value={s.greeting}
            onChange={(e) => set("greeting", e.target.value)}
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="ai-handoff">Hand-off message</Label>
          <Textarea
            id="ai-handoff"
            value={s.escalationMessage}
            onChange={(e) => set("escalationMessage", e.target.value)}
            rows={2}
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground">
            Sent when the AI agent can&apos;t resolve a request and creates a
            ticket for your team.
          </p>
        </div>

        <Separator />

        <div className="space-y-4">
          <ToggleRow
            id="ai-enabled"
            title="AI agent is active"
            description="When off, every message becomes a ticket for your team."
            checked={s.enabled}
            onChange={(v) => set("enabled", v)}
          />
          <ToggleRow
            id="ai-knowledge"
            title="Answer from knowledge articles"
            description="Use published articles to answer questions."
            checked={s.useKnowledge}
            onChange={(v) => set("useKnowledge", v)}
          />
          <ToggleRow
            id="ai-flows"
            title="Run Action Flows"
            description="Complete requests end to end with live flows."
            checked={s.useFlows}
            onChange={(v) => set("useFlows", v)}
          />
        </div>
      </CardContent>
      <CardFooter className="justify-end gap-2 border-t">
        <Button
          variant="ghost"
          disabled={!dirty || pending}
          onClick={() => setS(initial)}
        >
          Discard
        </Button>
        <Button disabled={!dirty || pending} onClick={save}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </CardFooter>
    </Card>
  )
}
