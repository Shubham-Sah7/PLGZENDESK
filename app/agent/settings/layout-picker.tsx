"use client"

import { useSyncExternalStore } from "react"

import {
  LAYOUT_OPTIONS,
  readLayout,
  subscribeLayout,
  writeLayout,
  type ShellLayout,
} from "@/components/relay/agent-shell"
import { cn } from "@/lib/utils"

function Preview({ layout }: { layout: ShellLayout }) {
  return (
    <div className="flex h-20 flex-col overflow-hidden rounded border bg-background">
      <div className="h-2.5 shrink-0 bg-[#2f3941]" />
      {layout === "topbar" ? (
        <div className="flex h-3 shrink-0 items-center gap-1 border-b px-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "h-1 w-4 rounded-sm",
                i === 0 ? "bg-foreground/60" : "bg-muted-foreground/25"
              )}
            />
          ))}
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {layout !== "topbar" ? (
          <div
            className={cn(
              "flex shrink-0 flex-col gap-1 border-r bg-muted/60 p-1.5",
              layout === "sidebar" ? "w-12" : "w-4 items-center px-0.5"
            )}
          >
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1 rounded-sm",
                  layout === "sidebar" ? "w-full" : "w-1.5",
                  i === 0 ? "bg-foreground/60" : "bg-muted-foreground/25"
                )}
              />
            ))}
          </div>
        ) : null}
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <span className="h-1.5 w-10 rounded-sm bg-muted-foreground/40" />
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1 w-full rounded-sm bg-muted" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function LayoutPicker() {
  const layout = useSyncExternalStore(
    subscribeLayout,
    readLayout,
    (): ShellLayout => "sidebar"
  )

  return (
    <div
      role="radiogroup"
      aria-label="Layout"
      className="grid gap-3 sm:grid-cols-3"
    >
      {LAYOUT_OPTIONS.map((opt) => {
        const selected = layout === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => writeLayout(opt.value)}
            className={cn(
              "space-y-2.5 rounded-md border p-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              selected && "border-foreground/70 ring-1 ring-foreground/70"
            )}
          >
            <Preview layout={opt.value} />
            <span className="block text-sm font-medium">{opt.label}</span>
            <span className="block text-xs text-muted-foreground">
              {opt.description}
            </span>
          </button>
        )
      })}
    </div>
  )
}
