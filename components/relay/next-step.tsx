import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ChecklistItem } from "@/lib/activation"

/** One clear next action for a trialist, instead of a long checklist. */
export function NextStep({
  items,
  completed,
  total,
}: {
  items: ChecklistItem[]
  completed: number
  total: number
}) {
  const next = items.find((i) => !i.done)
  if (!next) return null

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-md border bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-1" aria-hidden>
        {items.map((i) => (
          <span
            key={i.key}
            className={
              i.done
                ? "h-1.5 w-4 rounded-sm bg-primary"
                : i.key === next.key
                  ? "h-1.5 w-4 rounded-sm bg-primary/40"
                  : "h-1.5 w-4 rounded-sm bg-muted"
            }
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">
          Step {completed + 1} of {total}
        </p>
        <p className="text-sm font-medium">{next.title}</p>
        <p className="text-xs text-muted-foreground">{next.description}</p>
      </div>
      <Button size="sm" asChild className="shrink-0">
        <Link href={next.href}>
          {next.cta} <ArrowRightIcon />
        </Link>
      </Button>
    </div>
  )
}
