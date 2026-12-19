"use client"

import { useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  ChevronDownIcon,
  FileTextIcon,
  LockIcon,
  PaperclipIcon,
  ReplyIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { formatBytes, MAX_FILE_BYTES, MAX_FILES } from "@/lib/attachments"
import { STATUS_LABEL } from "@/lib/constants"
import { renderMacro, type MacroContext } from "@/lib/macros"
import type { TicketStatus } from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"
import { replyToTicket } from "../actions"

const SUBMIT_STATUSES: TicketStatus[] = ["OPEN", "PENDING", "ON_HOLD", "SOLVED"]

export function TicketComposer({
  ticketId,
  currentStatus,
  requesterName,
  suggestion,
  macros,
  macroContext,
}: {
  ticketId: string
  currentStatus: TicketStatus
  requesterName: string
  suggestion: { articleId: string; articleTitle: string; body: string } | null
  macros: {
    id: string
    title: string
    body: string
    setStatus: TicketStatus | null
  }[]
  macroContext: MacroContext
}) {
  const [mode, setMode] = useState<"public" | "internal">("public")
  const [body, setBody] = useState("")
  const [showSuggestion, setShowSuggestion] = useState(true)
  const [macroId, setMacroId] = useState<string | null>(null)
  const [macroStatus, setMacroStatus] = useState<TicketStatus | null>(null)
  const [macroOpen, setMacroOpen] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, startTransition] = useTransition()

  const defaultStatus: TicketStatus =
    macroStatus ??
    (currentStatus === "NEW"
      ? "OPEN"
      : currentStatus === "CLOSED"
        ? "SOLVED"
        : currentStatus)

  function applyMacro(m: (typeof macros)[number]) {
    setBody(renderMacro(m.body, macroContext))
    setMacroId(m.id)
    setMacroStatus(m.setStatus)
    setMode("public")
    setMacroOpen(false)
  }

  function addFiles(list: FileList | null) {
    if (!list) return
    const next = [...files]
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) {
        toast.error(`Attach up to ${MAX_FILES} files.`)
        break
      }
      if (f.size > MAX_FILE_BYTES) {
        toast.error(`${f.name} is over ${formatBytes(MAX_FILE_BYTES)}.`)
        continue
      }
      next.push(f)
    }
    setFiles(next)
    if (fileInput.current) fileInput.current.value = ""
  }

  function submit(status: TicketStatus) {
    startTransition(async () => {
      let form: FormData | undefined
      if (files.length) {
        form = new FormData()
        files.forEach((f) => form!.append("files", f))
      }
      const result = await replyToTicket(
        ticketId,
        {
          body,
          internal: mode === "internal",
          status,
          macroId,
        },
        form
      )
      if ("error" in result) {
        toast.error(result.error)
        return
      }
      setBody("")
      setFiles([])
      setMacroId(null)
      setMacroStatus(null)
      toast.success(
        mode === "internal"
          ? "Internal note added"
          : `Reply sent · ticket is ${STATUS_LABEL[status].toLowerCase()}`
      )
    })
  }

  return (
    <div className="space-y-3">
      {suggestion && showSuggestion && mode === "public" && !body && (
        <div className="flex items-start gap-3 rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          <FileTextIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <div className="font-medium">Suggested reply</div>
            <p className="text-xs text-muted-foreground">
              Drafted from “{suggestion.articleTitle}”. Review before sending.
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="xs" onClick={() => setBody(suggestion.body)}>
                Use draft
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setShowSuggestion(false)}
              >
                Dismiss
              </Button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Dismiss suggestion"
            onClick={() => setShowSuggestion(false)}
            className="text-muted-foreground hover:text-foreground"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      )}

      <div
        className={cn(
          "rounded-md border focus-within:ring-3 focus-within:ring-ring/30",
          mode === "internal" &&
            "border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/5"
        )}
      >
        <div className="flex items-center justify-between border-b px-2 py-1.5">
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as "public" | "internal")}
          >
            <TabsList className="h-8">
              <TabsTrigger value="public" className="text-xs">
                Public reply
              </TabsTrigger>
              <TabsTrigger value="internal" className="text-xs">
                <LockIcon className="size-3" /> Internal note
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <span className="hidden text-xs text-muted-foreground sm:block">
            {mode === "public"
              ? `To ${requesterName}`
              : "Only your team can see this"}
          </span>
        </div>
        <Textarea
          value={body}
          onChange={(e) => {
            setBody(e.target.value)
            if (!e.target.value) {
              setMacroId(null)
              setMacroStatus(null)
            }
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && body.trim())
              submit(defaultStatus)
          }}
          placeholder={
            mode === "public"
              ? "Write your reply…"
              : "Add a note for your team…"
          }
          rows={4}
          className="resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        {files.length ? (
          <ul className="flex flex-wrap gap-1.5 px-3 pb-2">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-sm border bg-background px-2 py-1 text-xs"
              >
                <PaperclipIcon className="size-3 text-muted-foreground" />
                <span className="max-w-40 truncate">{f.name}</span>
                <span className="text-muted-foreground">
                  {formatBytes(f.size)}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles(files.filter((_, j) => j !== i))}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center justify-between gap-2 px-3 pb-3">
          <div className="flex items-center gap-1">
            <Popover open={macroOpen} onOpenChange={setMacroOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 px-2">
                  <ReplyIcon /> Apply macro
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 p-0">
                <Command>
                  <CommandInput placeholder="Search macros…" />
                  <CommandList>
                    <CommandEmpty>
                      <span className="block">No macros found.</span>
                      <Link
                        href="/agent/macros"
                        className="mt-1 inline-block text-xs font-medium underline underline-offset-2"
                      >
                        Manage macros
                      </Link>
                    </CommandEmpty>
                    {macros.length ? (
                      <CommandGroup>
                        {macros.map((m) => (
                          <CommandItem
                            key={m.id}
                            value={m.title}
                            onSelect={() => applyMacro(m)}
                          >
                            <span className="flex-1 truncate">{m.title}</span>
                            {m.setStatus ? (
                              <span className="text-xs text-muted-foreground">
                                {STATUS_LABEL[m.setStatus]}
                              </span>
                            ) : null}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ) : null}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <input
              ref={fileInput}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
              aria-label="Attach files"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Attach files"
              title={`Attach up to ${MAX_FILES} files, ${formatBytes(MAX_FILE_BYTES)} each`}
              onClick={() => fileInput.current?.click()}
            >
              <PaperclipIcon />
            </Button>
            <span className="hidden text-xs text-muted-foreground md:inline">
              ⌘ + Enter to submit
            </span>
          </div>
          <ButtonGroup>
            <Button
              onClick={() => submit(defaultStatus)}
              disabled={pending || !body.trim()}
            >
              {pending
                ? "Submitting…"
                : `Submit as ${STATUS_LABEL[defaultStatus]}`}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  aria-label="Choose status"
                  disabled={pending || !body.trim()}
                >
                  <ChevronDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {SUBMIT_STATUSES.map((s) => (
                  <DropdownMenuItem key={s} onSelect={() => submit(s)}>
                    Submit as {STATUS_LABEL[s]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </ButtonGroup>
        </div>
      </div>
    </div>
  )
}
