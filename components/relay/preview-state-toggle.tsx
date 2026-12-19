"use client"

import { useSyncExternalStore, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { setPreviewMode } from "@/app/agent/actions"
import { cn } from "@/lib/utils"

export type PreviewMode = "filled" | "empty"

const COOKIE_NAME = "relay_preview_state"
const listeners = new Set<() => void>()

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function readCookie(): PreviewMode {
  if (typeof document === "undefined") return "filled"
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_NAME}=`))
  return match?.split("=")[1] === "empty" ? "empty" : "filled"
}

function notify() {
  listeners.forEach((cb) => cb())
}

export function PreviewStateToggle({
  initialMode,
  compact = false,
  className,
}: {
  initialMode?: PreviewMode
  compact?: boolean
  className?: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const mode = useSyncExternalStore(
    subscribe,
    readCookie,
    () => initialMode ?? "filled"
  )

  function switchTo(next: PreviewMode) {
    if (pending) return
    document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`
    notify()

    startTransition(async () => {
      try {
        await setPreviewMode(next)
        router.refresh()
        toast.success(
          next === "filled"
            ? "Switched to filled workspace state"
            : "Switched to empty state preview"
        )
      } catch {
        toast.error("Couldn't switch state. Please try again.")
      }
    })
  }

  return (
    <div
      role="group"
      aria-label="Data state"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border bg-muted/70 p-0.5 text-xs",
        className
      )}
    >
      <button
        type="button"
        disabled={pending}
        aria-pressed={mode === "filled"}
        onClick={() => switchTo("filled")}
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-medium transition-colors",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1",
          mode === "filled"
            ? "bg-[#2f3941] text-white shadow-xs"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        {pending && mode === "filled" ? (
          <Loader2Icon className="size-3 animate-spin" />
        ) : null}
        <span>Filled</span>
      </button>
      <button
        type="button"
        disabled={pending}
        aria-pressed={mode === "empty"}
        onClick={() => switchTo("empty")}
        className={cn(
          "inline-flex items-center gap-1 rounded-full font-medium transition-colors",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1",
          mode === "empty"
            ? "bg-[#2f3941] text-white shadow-xs"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        {pending && mode === "empty" ? (
          <Loader2Icon className="size-3 animate-spin" />
        ) : null}
        <span>Empty</span>
      </button>
    </div>
  )
}
