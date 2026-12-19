import { ClockIcon } from "lucide-react"

import { formatSla, type SlaState } from "@/lib/sla"
import { cn } from "@/lib/utils"

const LEVEL_STYLE: Record<SlaState["level"], string> = {
  ok: "border-border text-muted-foreground",
  risk: "border-amber-300 text-amber-700 dark:border-amber-500/50 dark:text-amber-400",
  breached:
    "border-red-300 bg-red-50 text-red-700 dark:border-red-500/50 dark:bg-red-500/10 dark:text-red-400",
}

export function SlaBadge({
  sla,
  showKind = false,
  className,
}: {
  sla: SlaState | null
  showKind?: boolean
  className?: string
}) {
  if (!sla) return null
  const kind = sla.kind === "first" ? "First reply" : "Next reply"
  const title = `${kind} target: ${sla.targetHours}h. ${
    sla.level === "breached" ? "Overdue by" : "Due in"
  } ${formatSla(sla.msLeft).replace("-", "")}.`
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-px text-[11px] font-medium whitespace-nowrap tabular-nums",
        LEVEL_STYLE[sla.level],
        className
      )}
    >
      <ClockIcon className="size-3" />
      {showKind ? `${kind} · ` : ""}
      {formatSla(sla.msLeft)}
    </span>
  )
}
