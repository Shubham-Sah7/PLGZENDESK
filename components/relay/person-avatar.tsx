import { avatarColor, initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export function PersonAvatar({
  name,
  className,
  bot = false,
}: {
  name: string
  className?: string
  bot?: boolean
}) {
  if (bot) {
    return (
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground",
          className
        )}
        aria-label={name}
      >
        <span className="text-[10px] font-semibold tracking-wide">AI</span>
      </span>
    )
  }
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
        avatarColor(name),
        className
      )}
      aria-label={name}
    >
      {initials(name)}
    </span>
  )
}
