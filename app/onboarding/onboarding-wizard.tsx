"use client"

import { useEffect, useState, useTransition } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  CheckIcon,
  Loader2Icon,
  MessageSquareTextIcon,
  MonitorIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { CompactAccountSwitcher } from "@/components/relay/account-switcher"
import {
  EmailGlyph,
  SlackGlyph,
  TeamsGlyph,
  WebPortalGlyph,
} from "@/components/relay/glyphs"
import { Logo } from "@/components/relay/logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { TONE_DESCRIPTION, TONE_LABEL } from "@/lib/constants"
import type { AiTone, UseCase } from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { createWorkspace } from "./actions"

const TEAM_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"]

const USE_CASES: {
  value: UseCase
  title: string
  body: string
  icon: typeof MonitorIcon
}[] = [
  {
    value: "IT",
    title: "IT support",
    body: "Access, devices, passwords, software",
    icon: MonitorIcon,
  },
  {
    value: "HR",
    title: "HR & People",
    body: "Leave, payroll, benefits, policies",
    icon: UsersIcon,
  },
  {
    value: "BOTH",
    title: "Both",
    body: "One front door for every request",
    icon: BriefcaseIcon,
  },
]

const CHANNELS = [
  { value: "SLACK", label: "Slack", icon: SlackGlyph },
  { value: "TEAMS", label: "Microsoft Teams", icon: TeamsGlyph },
  { value: "EMAIL", label: "Email", icon: EmailGlyph },
  { value: "WEB", label: "Web portal", icon: WebPortalGlyph },
]

const TONES: AiTone[] = ["FRIENDLY", "PROFESSIONAL", "CONCISE"]

const SAMPLE_ANSWERS: Record<AiTone, string> = {
  FRIENDLY:
    "Happy to help! I just sent a reset link to your work email. It's good for 30 minutes 🙂",
  PROFESSIONAL:
    "I have sent a password reset link to your work email address. The link is valid for 30 minutes.",
  CONCISE: "Reset link sent to your work email. Valid 30 min.",
}

const SETUP_STEPS = [
  "Creating your workspace",
  "Importing starter knowledge articles",
  "Drafting Action Flows for common requests",
  "Training your AI agent",
  "Adding sample tickets so you can explore",
]

function ChoiceCard({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "relative rounded-md border bg-card p-4 text-left transition-all hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        selected && "border-primary bg-primary/5 ring-1 ring-primary",
        className
      )}
    >
      {selected && (
        <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon className="size-3" />
        </span>
      )}
      {children}
    </button>
  )
}

export function OnboardingWizard({
  firstName,
  accountName,
  accountEmail,
}: {
  firstName: string | null
  accountName?: string | null
  accountEmail?: string | null
}) {
  const [step, setStep] = useState(0)
  const [workspaceName, setWorkspaceName] = useState("")
  const [teamSize, setTeamSize] = useState("")
  const [useCase, setUseCase] = useState<UseCase | null>(null)
  const [channels, setChannels] = useState<string[]>([])
  const [aiName, setAiName] = useState("Ava")
  const [tone, setTone] = useState<AiTone>("FRIENDLY")
  const [pending, startTransition] = useTransition()
  const [setupProgress, setSetupProgress] = useState(0)

  useEffect(() => {
    if (!pending) return
    const id = setInterval(
      () => setSetupProgress((p) => Math.min(p + 1, SETUP_STEPS.length - 1)),
      700
    )
    return () => clearInterval(id)
  }, [pending])

  const canContinue =
    step === 0
      ? workspaceName.trim().length > 0 && teamSize !== "" && useCase !== null
      : step === 1
        ? channels.length > 0
        : aiName.trim().length > 0

  function next() {
    if (!canContinue) return
    if (step < 2) {
      setStep(step + 1)
      return
    }
    setSetupProgress(0)
    startTransition(async () => {
      const result = await createWorkspace({
        workspaceName,
        teamSize,
        useCase: useCase!,
        channels,
        aiName,
        tone,
      })
      if (result?.error) toast.error(result.error)
    })
  }

  if (pending) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          <Logo />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Setting up {workspaceName}…
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This only takes a few seconds.
            </p>
          </div>
          <ul className="space-y-3">
            {SETUP_STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-3 text-sm">
                {i < setupProgress ? (
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <CheckIcon className="size-3" />
                  </span>
                ) : i === setupProgress ? (
                  <Loader2Icon className="size-5 animate-spin text-primary" />
                ) : (
                  <span className="size-5 rounded-full border" />
                )}
                <span
                  className={cn(i > setupProgress && "text-muted-foreground")}
                >
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_480px]">
      <div className="flex flex-col p-6 md:p-10">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              Step {step + 1} of 3
            </span>
            <CompactAccountSwitcher
              fallbackName={accountName ?? undefined}
              fallbackEmail={accountEmail ?? undefined}
            />
          </div>
        </div>
        <Progress value={((step + 1) / 3) * 100} className="mt-6 h-1.5" />

        <form
          className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-10"
          onSubmit={(e) => {
            e.preventDefault()
            next()
          }}
        >
          {step === 0 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">
                  {firstName ? `Welcome, ${firstName}!` : "Welcome!"} Let&apos;s
                  set up your service desk
                </h1>
                <p className="mt-2 text-muted-foreground">
                  We&apos;ll tailor your trial with starter content for your
                  team.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="workspace">Company or team name</Label>
                <Input
                  id="workspace"
                  autoFocus
                  placeholder="Acme Inc."
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  maxLength={60}
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label>How many employees will you support?</Label>
                <div className="flex flex-wrap gap-2">
                  {TEAM_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={teamSize === size}
                      onClick={() => setTeamSize(size)}
                      className={cn(
                        "rounded-md border px-4 py-1.5 text-sm transition-colors hover:border-primary/50",
                        teamSize === size &&
                          "border-primary bg-primary text-primary-foreground"
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>What will your team handle?</Label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {USE_CASES.map((u) => (
                    <ChoiceCard
                      key={u.value}
                      selected={useCase === u.value}
                      onClick={() => setUseCase(u.value)}
                    >
                      <u.icon className="size-5 text-primary" />
                      <div className="mt-3 font-medium">{u.title}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {u.body}
                      </div>
                    </ChoiceCard>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">
                  Where do employees ask for help today?
                </h1>
                <p className="mt-2 text-muted-foreground">
                  Pick all that apply. We&apos;ll suggest the fastest way to
                  deploy your AI agent.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {CHANNELS.map((c) => {
                  const selected = channels.includes(c.value)
                  return (
                    <ChoiceCard
                      key={c.value}
                      selected={selected}
                      onClick={() =>
                        setChannels((prev) =>
                          selected
                            ? prev.filter((v) => v !== c.value)
                            : [...prev, c.value]
                        )
                      }
                      className="flex items-center gap-3"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-white dark:bg-zinc-900">
                        <c.icon className="size-5" />
                      </span>
                      <span className="font-medium">{c.label}</span>
                    </ChoiceCard>
                  )
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">
                  Meet your AI agent
                </h1>
                <p className="mt-2 text-muted-foreground">
                  It answers employees from your knowledge and runs your Action
                  Flows. You can change this anytime.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ai-name">Name</Label>
                <Input
                  id="ai-name"
                  value={aiName}
                  onChange={(e) => setAiName(e.target.value)}
                  maxLength={30}
                  className="h-10 max-w-xs"
                />
              </div>
              <div className="space-y-2">
                <Label>Tone of voice</Label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {TONES.map((t) => (
                    <ChoiceCard
                      key={t}
                      selected={tone === t}
                      onClick={() => setTone(t)}
                    >
                      <div className="font-medium">{TONE_LABEL[t]}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {TONE_DESCRIPTION[t]}
                      </div>
                    </ChoiceCard>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="mt-10 flex items-center justify-between">
            {step > 0 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeftIcon /> Back
              </Button>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              size="lg"
              disabled={!canContinue}
              className="h-10 px-5"
            >
              {step === 2 ? "Create my workspace" : "Continue"}{" "}
              <ArrowRightIcon />
            </Button>
          </div>
        </form>
      </div>

      <aside className="hidden flex-col justify-center bg-sidebar p-10 lg:flex">
        <p className="mb-4 text-xs font-medium tracking-wider text-sidebar-foreground/60 uppercase">
          Live preview
        </p>
        <div className="overflow-hidden rounded-md bg-white text-zinc-900 shadow-2xl">
          <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold">
            {channels.includes("TEAMS") && !channels.includes("SLACK") ? (
              <TeamsGlyph />
            ) : (
              <SlackGlyph />
            )}
            {channels.includes("TEAMS") && !channels.includes("SLACK")
              ? "Chat"
              : "# it-help"}
          </div>
          <div className="space-y-4 p-4 text-sm">
            <div className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sky-600 text-xs font-semibold text-white">
                AM
              </span>
              <div>
                <div className="text-xs font-semibold">
                  Aarav Mehta{" "}
                  <span className="font-normal text-zinc-500">10:02 AM</span>
                </div>
                <p>I&apos;m locked out of Okta, can you reset my password?</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white">
                <MessageSquareTextIcon className="size-4" />
              </span>
              <div>
                <div className="text-xs font-semibold">
                  {aiName.trim() || "AI agent"}{" "}
                  <span className="rounded bg-zinc-100 px-1 py-px text-[10px] font-medium text-zinc-500">
                    APP
                  </span>{" "}
                  <span className="font-normal text-zinc-500">10:02 AM</span>
                </div>
                <p>{SAMPLE_ANSWERS[tone]}</p>
                <div className="mt-2 rounded-md border-l-4 border-emerald-600 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                  ✓ Okta: password reset link sent
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-6 text-sm text-sidebar-foreground/70">
          {workspaceName.trim() ? `${workspaceName.trim()}'s` : "Your"}{" "}
          employees get answers where they already work. Anything the AI agent
          can&apos;t solve becomes a ticket for your team.
        </p>
      </aside>
    </div>
  )
}
