import { STATUS_LABEL, STATUS_STYLE } from "@/lib/constants"
import type { TicketStatus } from "@/lib/generated/prisma/enums"
import { cn } from "@/lib/utils"

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        STATUS_STYLE[status],
        className
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
